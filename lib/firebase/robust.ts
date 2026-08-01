import { ref, runTransaction, get, update } from 'firebase/database';
import { getFirebase } from './client';

// Note: This file contains robust transaction-based functions
// but is not currently imported to avoid circular dependencies
// These can be used in future iterations for enhanced race condition handling

// Helper to get db and throw if not initialized
const getDb = () => {
  const firebase = getFirebase();
  if (!firebase || !firebase.db) throw new Error('Firebase not initialized');
  return firebase.db;
};
import { RoomMeta, Player } from '../types/room';
import { GameState } from '../types/game';

/**
 * Robust room creation with collision handling using transactions
 * This prevents the race condition described in spec file 22, scenario 3
 */
export const createRoomRobust = async (hostName: string, hostUid: string): Promise<string> => {
  const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  
  const generateRoomCode = (): string => {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += ROOM_CODE_CHARS.charAt(Math.floor(Math.random() * ROOM_CODE_CHARS.length));
    }
    return code;
  };

  const now = Date.now();

  // Use transaction to ensure atomic room creation
  let roomCode: string;
  let attempts = 0;
  const maxAttempts = 10;

  while (attempts < maxAttempts) {
    roomCode = generateRoomCode();
    attempts++;

    try {
      const roomRef = ref(getDb(), `rooms/${roomCode}`);

      const result = await runTransaction(roomRef, (currentData) => {
        if (currentData !== null) {
          // Room already exists, abort transaction
          return;
        }

        // Create new room data
        return {
          meta: {
            hostUid,
            createdAt: now,
            status: 'lobby',
            roomCode,
          },
          players: {
            [hostUid]: {
              name: hostName,
              joinedAt: now,
              isHost: true,
              hasBeenSubject: false,
              connectionState: 'online',
              totalScore: 0,
            },
          },
          game: {
            phase: 'lobby',
            currentSubjectUid: '',
            subjectOrder: [],
            currentRoundIndex: 0,
            currentQuestionIndex: 0,
            roundQuestionIds: [],
            subjectAnswers: {},
            mood: 75,
            scareFiredThisRound: false,
          },
        };
      });

      if (result.committed) {
        return roomCode;
      }
      // Transaction aborted (room exists), try again
    } catch (error) {
      console.error('Transaction failed:', error);
      throw new Error('Failed to create room');
    }
  }

  throw new Error('Failed to generate unique room code');
};

/**
 * Robust game start that prevents the race condition from spec file 22, scenario 6
 * Uses transaction to ensure atomic read of players and write of subjectOrder
 */
export const startGameRobust = async (roomCode: string): Promise<void> => {
  const roomRef = ref(getDb(), `rooms/${roomCode}`);

  return new Promise((resolve, reject) => {
    runTransaction(roomRef, (roomData) => {
      if (!roomData) {
        throw new Error('Room not found');
      }

      if (roomData.meta.status !== 'lobby') {
        throw new Error('Game already started');
      }

      const players = roomData.players;
      const playerCount = Object.keys(players).length;

      if (playerCount < 3) {
        throw new Error('Need at least 3 players');
      }

      // Compute subject order from current players snapshot
      const subjectOrder = Object.entries(players)
        .sort(([, a], [, b]) => (a as any).joinedAt - (b as any).joinedAt)
        .map(([uid]) => uid);

      // Update room state atomically
      return {
        ...roomData,
        meta: {
          ...roomData.meta,
          status: 'active',
        },
        game: {
          ...roomData.game,
          phase: 'subject_selecting_questions',
          subjectOrder,
          currentSubjectUid: subjectOrder[0],
          currentRoundIndex: 0,
        },
      };
    }).then((result) => {
      if (result.committed) {
        resolve();
      } else {
        reject(new Error('Transaction failed - game may have been started by another client'));
      }
    }).catch(reject);
  });
};

/**
 * Robust phase transition using transaction to prevent race conditions
 * This prevents multiple clients from triggering the same transition
 */
export const transitionPhaseRobust = async (
  roomCode: string,
  currentPhase: string,
  newPhase: string,
  additionalUpdates: any = {}
): Promise<void> => {
  const phaseRef = ref(getDb(), `rooms/${roomCode}/game/phase`);

  return new Promise((resolve, reject) => {
    runTransaction(phaseRef, (currentPhaseValue) => {
      if (currentPhaseValue !== currentPhase) {
        // Phase has already moved on, abort
        return;
      }

      // Update to new phase
      return newPhase;
    }).then(async (result) => {
      if (result.committed) {
        // Apply additional updates after successful phase transition
        if (Object.keys(additionalUpdates).length > 0) {
          await update(ref(getDb(), `rooms/${roomCode}`), additionalUpdates);
        }
        resolve();
      } else {
        // Transaction failed - another client probably handled it
        resolve(); // Don't reject, just acknowledge
      }
    }).catch(reject);
  });
};

/**
 * Handles the reveal transition with proper race condition prevention
 * This addresses spec file 22, scenario 1 (simultaneous last-guess submissions)
 */
export const triggerRevealRobust = async (roomCode: string, questionId: string): Promise<void> => {
  const roomRef = ref(getDb(), `rooms/${roomCode}`);

  return new Promise((resolve, reject) => {
    runTransaction(roomRef, (roomData) => {
      if (!roomData) {
        throw new Error('Room not found');
      }

      const game = roomData.game;
      if (game.phase !== 'guessing') {
        // Already moved past guessing, abort
        return;
      }

      // Check if this is the current question
      const currentQuestionId = game.roundQuestionIds[game.currentQuestionIndex];
      if (questionId !== currentQuestionId) {
        return;
      }

      // Get all expected guessers
      const players = roomData.players;
      const expectedGuessers = Object.keys(players).filter(uid => uid !== game.currentSubjectUid);

      // Check guesses for this question
      const guesses = roomData.guesses?.[questionId] || {};
      const submittedCount = Object.keys(guesses).length;

      if (submittedCount < expectedGuessers.length) {
        // Not all guesses in yet, abort
        return;
      }

      // All guesses in - transition to revealing
      return {
        ...roomData,
        game: {
          ...game,
          phase: 'revealing',
        },
      };
    }).then((result) => {
      if (result.committed) {
        // This client won the race - trigger the actual reveal computation
        resolve();
      } else {
        // Another client handled it
        resolve();
      }
    }).catch(reject);
  });
};
