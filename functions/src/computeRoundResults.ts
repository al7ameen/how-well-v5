import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

// Initialize Firebase Admin (singleton pattern)
if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.database();

/**
 * Cloud Function to compute round results when all questions are complete
 */
export const computeRoundResults = functions.database
  .ref('/rooms/{roomCode}/game/phase')
  .onUpdate(async (change, context) => {
    const { roomCode } = context.params;
    const newPhase = change.after.val();

    // Only trigger when phase changes to round_results
    if (newPhase !== 'round_results') {
      return null;
    }

    // Get room data
    const roomRef = db.ref(`rooms/${roomCode}`);
    const roomSnapshot = await roomRef.once('value');
    
    if (!roomSnapshot.exists()) {
      return null;
    }

    const roomData = roomSnapshot.val();
    const game = roomData.game;
    const players = roomData.players;

    const roundIndex = game.currentRoundIndex;
    const subjectUid = game.currentSubjectUid;
    const finalMood = game.mood;

    // Compute points awarded this round from all guesses
    const pointsAwarded: { [uid: string]: number } = {};
    const questionIds = game.roundQuestionIds;

    for (const questionId of questionIds) {
      const guessesRef = db.ref(`rooms/${roomCode}/guesses/${questionId}`);
      const guessesSnapshot = await guessesRef.once('value');
      
      if (guessesSnapshot.exists()) {
        const guesses = guessesSnapshot.val();
        const subjectAnswer = game.subjectAnswers[questionId];

        Object.entries(guesses).forEach(([guesserUid, guess]: [string, any]) => {
          const isCorrect = guess.selectedOptionIndex === subjectAnswer;
          if (isCorrect) {
            pointsAwarded[guesserUid] = (pointsAwarded[guesserUid] || 0) + 100;
          }
        });
      }
    }

    // Compute round awards
    const roundAwards = computeRoundAwards(pointsAwarded, subjectUid, players);

    // Mark subject as having been subject
    await db.ref(`rooms/${roomCode}/players/${subjectUid}/hasBeenSubject`).set(true);

    // Write round results
    const roundResults = {
      subjectUid,
      finalMood,
      pointsAwarded,
      roundAwards,
    };

    await db.ref(`rooms/${roomCode}/roundResults/${roundIndex}`).set(roundResults);

    return null;
  });

/**
 * Computes round awards (Best Guesser, Most Wrong, Mood Saver)
 */
function computeRoundAwards(
  pointsAwarded: { [uid: string]: number },
  subjectUid: string,
  players: any
): any[] {
  const awards: any[] = [];

  // Find best guesser (most points this round)
  let maxPoints = 0;
  let bestGuesser: string | null = null;
  Object.entries(pointsAwarded).forEach(([uid, points]) => {
    if (points > maxPoints) {
      maxPoints = points;
      bestGuesser = uid;
    }
  });

  if (bestGuesser && maxPoints > 0) {
    awards.push({
      type: 'best_guesser',
      recipientUid: bestGuesser,
      description: 'Most correct answers this round',
    });
  }

  // Find most wrong (least points, excluding subject)
  let minPoints = Infinity;
  let mostWrong: string | null = null;
  Object.entries(pointsAwarded).forEach(([uid, points]) => {
    if (uid !== subjectUid && points < minPoints) {
      minPoints = points;
      mostWrong = uid;
    }
  });

  if (mostWrong && minPoints < 500) { // Only if they actually got some wrong
    awards.push({
      type: 'most_wrong',
      recipientUid: mostWrong,
      description: 'Most incorrect answers this round',
    });
  }

  // Mood Saver would require tracking which specific guess prevented scare
  // For v1, we'll skip this as it requires more detailed tracking

  return awards;
}
