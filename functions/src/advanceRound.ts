import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

// Initialize Firebase Admin (singleton pattern)
if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.database();

/**
 * Cloud Function to handle automatic round advancement
 * This is called when players tap "Continue" after round results
 */
export const advanceRound = functions.https.onCall(async (data, context) => {
  // Check authentication
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
  }

  const { roomCode } = data;
  const uid = context.auth.uid;

  // Get room data
  const roomRef = db.ref(`rooms/${roomCode}`);
  const roomSnapshot = await roomRef.once('value');
  
  if (!roomSnapshot.exists()) {
    throw new functions.https.HttpsError('not-found', 'Room not found');
  }

  const roomData = roomSnapshot.val();
  const game = roomData.game;
  const players = roomData.players;

  // Check if player is in the room
  if (!players[uid]) {
    throw new functions.https.HttpsError('permission-denied', 'Player not in room');
  }

  // Check if phase is round_results
  if (game.phase !== 'round_results') {
    throw new functions.https.HttpsError('failed-precondition', 'Not in round results phase');
  }

  // Find next subject
  const subjectOrder = game.subjectOrder;
  const currentRoundIndex = game.currentRoundIndex;
  const nextSubjectUid = subjectOrder[currentRoundIndex + 1];

  if (!nextSubjectUid) {
    // All players have been subject - go to final leaderboard
    await roomRef.update({
      'meta/status': 'finished',
      'game/phase': 'final_leaderboard',
    });

    // Compute session awards
    await computeSessionAwards(roomCode, players);

    return { success: true, nextPhase: 'final_leaderboard' };
  }

  // Advance to next round
  const nextRoundIndex = currentRoundIndex + 1;

  await roomRef.update({
    'game/phase': 'subject_selecting_questions',
    'game/currentSubjectUid': nextSubjectUid,
    'game/currentRoundIndex': nextRoundIndex,
    'game/currentQuestionIndex': 0,
    'game/roundQuestionIds': [],
    'game/subjectAnswers': {},
    'game/mood': 75,
    'game/scareFiredThisRound': false,
  });

  return { success: true, nextPhase: 'subject_selecting_questions', nextSubjectUid };
});

/**
 * Computes session awards (Champion, Best Friend, Wildcard)
 */
async function computeSessionAwards(roomCode: string, players: any) {
  const sessionAwards: any[] = [];

  // Find Champion (highest total score)
  let maxScore = 0;
  let champion: string | null = null;
  Object.entries(players).forEach(([uid, player]) => {
    if (player.totalScore > maxScore) {
      maxScore = player.totalScore;
      champion = uid;
    }
  });

  if (champion) {
    sessionAwards.push({
      type: 'champion',
      recipientUid: champion,
      description: 'Highest total score',
    });
  }

  // Best Friend (highest correct guess rate) would require tracking total correct guesses
  // For v1, we'll use total score as a proxy since we don't track total correct guesses separately

  // Wildcard (most incorrect guesses) would also require additional tracking
  // For v1, we'll skip this

  // Write session awards to game state
  await db.ref(`rooms/${roomCode}/game/sessionAwards`).set(sessionAwards);
}
