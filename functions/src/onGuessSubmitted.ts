import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

// Initialize Firebase Admin (singleton pattern)
if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.database();

// Mood logic functions (duplicated from lib/game-logic/mood.ts for Cloud Functions)
function getMoodBand(mood: number): string {
  if (mood >= 65) return 'happy';
  if (mood >= 40) return 'uneasy';
  if (mood >= 20) return 'hurt';
  return 'scared';
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function getMoodCeiling(scareFiredThisRound: boolean): number {
  return scareFiredThisRound ? 64 : 100;
}

function applyMoodChange(currentMood: number, isCorrect: boolean, scareFiredThisRound: boolean): number {
  const delta = isCorrect ? 8 : -15;
  const ceiling = getMoodCeiling(scareFiredThisRound);
  return clamp(currentMood + delta, 0, ceiling);
}

function applyMultipleMoodChanges(initialMood: number, isCorrectArray: boolean[], scareFiredThisRound: boolean): number {
  let mood = initialMood;
  for (const isCorrect of isCorrectArray) {
    mood = applyMoodChange(mood, isCorrect, scareFiredThisRound);
  }
  return mood;
}

function shouldTriggerScare(newMood: number, scareFiredThisRound: boolean): boolean {
  return newMood <= 19 && !scareFiredThisRound;
}

function getScoreForGuess(isCorrect: boolean): number {
  return isCorrect ? 100 : 0;
}

/**
 * Cloud Function triggered when a guess is submitted
 * Checks if all guessers have submitted and triggers reveal with mood/scoring computation
 */
export const onGuessSubmitted = functions.database
  .ref('/rooms/{roomCode}/guesses/{questionId}/{uid}')
  .onWrite(async (change, context) => {
    const { roomCode, questionId, uid } = context.params;

    // Get room data
    const roomRef = db.ref(`rooms/${roomCode}`);
    const roomSnapshot = await roomRef.once('value');
    
    if (!roomSnapshot.exists()) {
      return null;
    }

    const roomData = roomSnapshot.val();
    const game = roomData.game;
    const players = roomData.players;

    // Only proceed if in guessing phase
    if (game.phase !== 'guessing') {
      return null;
    }

    // Check if this is the current question
    const currentQuestionId = game.roundQuestionIds[game.currentQuestionIndex];
    if (questionId !== currentQuestionId) {
      return null;
    }

    // Get all guesses for this question
    const guessesRef = db.ref(`rooms/${roomCode}/guesses/${questionId}`);
    const guessesSnapshot = await guessesRef.once('value');
    
    if (!guessesSnapshot.exists()) {
      return null;
    }

    const guesses = guessesSnapshot.val();
    const guesserUids = Object.keys(guesses);

    // Count how many guessers should be submitting (all players except subject)
    const expectedGuessers = Object.keys(players).filter(puid => puid !== game.currentSubjectUid);
    
    // Check if all expected guessers have submitted
    if (guesserUids.length < expectedGuessers.length) {
      return null; // Wait for more submissions
    }

    // All guesses are in - trigger reveal with mood/scoring computation
    return await computeReveal(roomCode, questionId, game, guesses, players);
  });

/**
 * Computes the reveal with mood updates and scoring
 */
async function computeReveal(
  roomCode: string,
  questionId: string,
  game: any,
  guesses: any,
  players: any
) {
  const subjectAnswers = game.subjectAnswers;
  const subjectAnswer = subjectAnswers[questionId];
  const currentMood = game.mood;
  const scareFiredThisRound = game.scareFiredThisRound;

  // Compute results for each guesser
  const results: any = {};
  const isCorrectArray: boolean[] = [];
  const pointsAwarded: { [uid: string]: number } = {};

  Object.entries(guesses).forEach(([guesserUid, guess]: [string, any]) => {
    const isCorrect = guess.selectedOptionIndex === subjectAnswer;
    isCorrectArray.push(isCorrect);
    
    results[guesserUid] = {
      isCorrect,
      selectedOptionIndex: guess.selectedOptionIndex,
    };

    // Award points for correct guesses
    if (isCorrect) {
      const points = getScoreForGuess(true);
      pointsAwarded[guesserUid] = points;

      // Update player's total score
      const playerRef = db.ref(`rooms/${roomCode}/players/${guesserUid}/totalScore`);
      await playerRef.transaction((currentScore) => (currentScore || 0) + points);
    }
  });

  // Apply mood changes
  const newMood = applyMultipleMoodChanges(currentMood, isCorrectArray, scareFiredThisRound);

  // Check if scare should trigger
  const shouldTrigger = shouldTriggerScare(newMood, scareFiredThisRound);

  // Update game state
  const updates: any = {
    'game/mood': newMood,
  };

  if (shouldTrigger) {
    updates['game/scareFiredThisRound'] = true;
    updates['game/phase'] = 'scare';
  } else {
    updates['game/phase'] = 'revealing';
  }

  await db.ref(`rooms/${roomCode}`).update(updates);

  return null;
}
