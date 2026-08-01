import { ref, set, update, runTransaction } from 'firebase/database';
import { getFirebase } from './client';
import { GamePhase } from '../types/game';

/**
 * Transitions the game phase
 * Per spec file 19, different transitions have different authorized writers
 * This is a helper that should be called by the appropriate writer
 * @param roomCode - room code
 * @param newPhase - new phase to transition to
 * @param additionalUpdates - any additional state updates to apply with the phase change
 */
export const transitionPhase = async (
  roomCode: string,
  newPhase: GamePhase,
  additionalUpdates: any = {}
): Promise<void> => {
  const firebase = getFirebase();
  if (!firebase || !firebase.db) throw new Error('Firebase not initialized');
  
  const updates: any = {
    'game/phase': newPhase,
    ...additionalUpdates,
  };

  await update(ref(firebase.db, `rooms/${roomCode}`), updates);
};

/**
 * Transitions from lobby to subject_selecting_questions (host only)
 * @param roomCode - room code
 * @param subjectOrder - array of player UIDs in subject order
 */
export const startGamePhase = async (
  roomCode: string,
  subjectOrder: string[]
): Promise<void> => {
  await transitionPhase(roomCode, 'subject_selecting_questions', {
    'meta/status': 'active',
    'game/subjectOrder': subjectOrder,
    'game/currentSubjectUid': subjectOrder[0],
    'game/currentRoundIndex': 0,
  });
};

/**
 * Transitions from subject_selecting_questions to subject_answering (subject only)
 * @param roomCode - room code
 * @param roundQuestionIds - array of 5 question IDs selected by subject
 */
export const lockQuestionSelection = async (
  roomCode: string,
  roundQuestionIds: string[]
): Promise<void> => {
  await transitionPhase(roomCode, 'subject_answering', {
    'game/roundQuestionIds': roundQuestionIds,
  });
};

/**
 * Transitions from subject_answering to subject_locked_waiting (subject only)
 * @param roomCode - room code
 * @param subjectAnswers - map of questionId to selected option index
 */
export const lockSubjectAnswers = async (
  roomCode: string,
  subjectAnswers: { [questionId: string]: number }
): Promise<void> => {
  await transitionPhase(roomCode, 'subject_locked_waiting', {
    'game/subjectAnswers': subjectAnswers,
  });
};

/**
 * Transitions from subject_locked_waiting to guessing (automatic)
 * @param roomCode - room code
 */
export const startGuessingPhase = async (roomCode: string): Promise<void> => {
  await transitionPhase(roomCode, 'guessing', {
    'game/currentQuestionIndex': 0,
  });
};

/**
 * Transitions from guessing to revealing (system - Cloud Function or last guesser)
 * @param roomCode - room code
 */
export const transitionToReveal = async (roomCode: string): Promise<void> => {
  await transitionPhase(roomCode, 'revealing');
};

/**
 * Transitions from revealing to scare (system - after mood calculation)
 * @param roomCode - room code
 */
export const transitionToScare = async (roomCode: string): Promise<void> => {
  await transitionPhase(roomCode, 'scare', {
    'game/scareFiredThisRound': true,
  });
};

/**
 * Transitions from revealing to next question or round_results (system)
 * @param roomCode - room code
 * @param nextQuestionIndex - next question index, or -1 if round is complete
 */
export const advanceFromReveal = async (
  roomCode: string,
  nextQuestionIndex: number
): Promise<void> => {
  if (nextQuestionIndex >= 5) {
    // Round complete
    await transitionPhase(roomCode, 'round_results');
  } else {
    // Next question
    await transitionPhase(roomCode, 'guessing', {
      'game/currentQuestionIndex': nextQuestionIndex,
    });
  }
};

/**
 * Transitions from scare to next question or round_results (system)
 * @param roomCode - room code
 * @param nextQuestionIndex - next question index, or -1 if round is complete
 */
export const advanceFromScare = async (
  roomCode: string,
  nextQuestionIndex: number
): Promise<void> => {
  if (nextQuestionIndex >= 5) {
    // Round complete
    await transitionPhase(roomCode, 'round_results');
  } else {
    // Next question
    await transitionPhase(roomCode, 'guessing', {
      'game/currentQuestionIndex': nextQuestionIndex,
    });
  }
};

/**
 * Transitions from round_results to next round or final_leaderboard (any player)
 * @param roomCode - room code
 * @param nextSubjectUid - UID of next subject, or undefined if session complete
 */
export const advanceFromRoundResults = async (
  roomCode: string,
  nextSubjectUid?: string
): Promise<void> => {
  if (!nextSubjectUid) {
    // Session complete
    await transitionPhase(roomCode, 'final_leaderboard', {
      'meta/status': 'finished',
    });
  } else {
    // Next round
    await transitionPhase(roomCode, 'subject_selecting_questions', {
      'game/currentSubjectUid': nextSubjectUid,
      'game/currentRoundIndex': incrementRoundIndex(roomCode),
      'game/currentQuestionIndex': 0,
      'game/roundQuestionIds': [],
      'game/subjectAnswers': {},
      'game/mood': 75,
      'game/scareFiredThisRound': false,
    });
  }
};

/**
 * Helper to increment round index atomically
 * @param roomCode - room code
 */
const incrementRoundIndex = async (roomCode: string): Promise<number> => {
  const firebase = getFirebase();
  if (!firebase || !firebase.db) throw new Error('Firebase not initialized');
  
  const roundIndexRef = ref(firebase.db, `rooms/${roomCode}/game/currentRoundIndex`);
  
  return new Promise((resolve, reject) => {
    runTransaction(roundIndexRef, (currentValue) => {
      return (currentValue || 0) + 1;
    }).then((result) => {
      if (result.committed) {
        resolve(result.snapshot.val());
      } else {
        reject(new Error('Transaction failed'));
      }
    }).catch(reject);
  });
};

/**
 * Writes round results
 * @param roomCode - room code
 * @param roundIndex - round index
 * @param results - round results data
 */
export const writeRoundResults = async (
  roomCode: string,
  roundIndex: number,
  results: any
): Promise<void> => {
  const firebase = getFirebase();
  if (!firebase || !firebase.db) throw new Error('Firebase not initialized');
  
  await set(ref(firebase.db, `rooms/${roomCode}/roundResults/${roundIndex}`), results);
};

/**
 * Updates a player's total score (trusted write)
 * @param roomCode - room code
 * @param playerUid - player UID
 * @param pointsToAdd - points to add
 */
export const updatePlayerScore = async (
  roomCode: string,
  playerUid: string,
  pointsToAdd: number
): Promise<void> => {
  const firebase = getFirebase();
  if (!firebase || !firebase.db) throw new Error('Firebase not initialized');
  
  const scoreRef = ref(firebase.db, `rooms/${roomCode}/players/${playerUid}/totalScore`);
  
  return new Promise((resolve, reject) => {
    runTransaction(scoreRef, (currentValue) => {
      return (currentValue || 0) + pointsToAdd;
    }).then((result) => {
      if (result.committed) {
        resolve();
      } else {
        reject(new Error('Transaction failed'));
      }
    }).catch(reject);
  });
};

/**
 * Marks a player as having been subject
 * @param roomCode - room code
 * @param playerUid - player UID
 */
export const markPlayerAsSubject = async (
  roomCode: string,
  playerUid: string
): Promise<void> => {
  const firebase = getFirebase();
  if (!firebase || !firebase.db) throw new Error('Firebase not initialized');
  
  await set(ref(firebase.db, `rooms/${roomCode}/players/${playerUid}/hasBeenSubject`), true);
};

/**
 * Updates the game mood
 * @param roomCode - room code
 * @param newMood - new mood value
 */
export const updateMood = async (roomCode: string, newMood: number): Promise<void> => {
  const firebase = getFirebase();
  if (!firebase || !firebase.db) throw new Error('Firebase not initialized');
  
  await set(ref(firebase.db, `rooms/${roomCode}/game/mood`), newMood);
};
