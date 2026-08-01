import { ref, set, get, update, push, child, remove, runTransaction } from 'firebase/database';
import { getFirebase } from './client';
import { RoomMeta, Player } from '../types/room';
import { GameState } from '../types/game';

// Helper to get db and throw if not initialized
const getDb = () => {
  const firebase = getFirebase();
  if (!firebase || !firebase.db) throw new Error('Firebase not initialized');
  return firebase.db;
};

// Room code generation (4 chars, excluding ambiguous characters)
const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // No 0, O, 1, I, L

/**
 * Generates a random 4-character room code
 */
const generateRoomCode = (): string => {
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += ROOM_CODE_CHARS.charAt(Math.floor(Math.random() * ROOM_CODE_CHARS.length));
  }
  return code;
};

/**
 * Creates a new room with the host as the first player
 * Uses robust creation with collision handling
 * @param hostName - display name of the host
 * @param hostUid - Firebase auth UID of the host
 * @returns room code
 */
export const createRoom = async (hostName: string, hostUid: string): Promise<string> => {
  // Generate a unique room code (collision handling)
  let roomCode: string;
  let roomExists = true;
  let attempts = 0;
  const maxAttempts = 10;

  do {
    roomCode = generateRoomCode();
    const roomRef = ref(getDb(), `rooms/${roomCode}/meta`);
    const snapshot = await get(roomRef);
    roomExists = snapshot.exists();
    attempts++;
  } while (roomExists && attempts < maxAttempts);

  if (roomExists) {
    throw new Error('Failed to generate unique room code');
  }

  const now = Date.now();

  // Create room meta
  const roomMeta: RoomMeta = {
    hostUid,
    createdAt: now,
    status: 'lobby',
    roomCode,
  };

  // Create host player
  const hostPlayer: Player = {
    name: hostName,
    joinedAt: now,
    isHost: true,
    hasBeenSubject: false,
    connectionState: 'online',
    totalScore: 0,
  };

  // Initialize game state
  const gameState: Partial<GameState> = {
    phase: 'lobby',
    currentSubjectUid: '',
    subjectOrder: [],
    currentRoundIndex: 0,
    currentQuestionIndex: 0,
    roundQuestionIds: [],
    subjectAnswers: {},
    mood: 75,
    scareFiredThisRound: false,
  };

  // Write all at once
  await set(ref(getDb(), `rooms/${roomCode}/meta`), roomMeta);
  await set(ref(getDb(), `rooms/${roomCode}/players/${hostUid}`), hostPlayer);
  await set(ref(getDb(), `rooms/${roomCode}/game`), gameState);

  return roomCode;
};

/**
 * Joins an existing room
 * @param roomCode - room code to join
 * @param playerName - display name of the joining player
 * @param playerUid - Firebase auth UID of the joining player
 * @throws error if room doesn't exist, is full, or game has started
 */
export const joinRoom = async (
  roomCode: string,
  playerName: string,
  playerUid: string
): Promise<void> => {
  const roomRef = ref(getDb(), `rooms/${roomCode}`);
  const snapshot = await get(roomRef);

  if (!snapshot.exists()) {
    throw new Error('Room not found');
  }

  const roomData = snapshot.val();
  const meta = roomData.meta as RoomMeta;
  const players = roomData.players as { [uid: string]: Player };

  // Check if game has already started
  if (meta.status !== 'lobby') {
    throw new Error('Game has already started');
  }

  // Check if room is full (max 8 players)
  const playerCount = Object.keys(players).length;
  if (playerCount >= 8) {
    throw new Error('Room is full');
  }

  // Check if player is already in the room
  if (players[playerUid]) {
    throw new Error('Already in this room');
  }

  // Add the new player
  const newPlayer: Player = {
    name: playerName,
    joinedAt: Date.now(),
    isHost: false,
    hasBeenSubject: false,
    connectionState: 'online',
    totalScore: 0,
  };

  await set(ref(getDb(), `rooms/${roomCode}/players/${playerUid}`), newPlayer);
};

/**
 * Gets room data
 * @param roomCode - room code
 * @returns room data or null if not found
 */
export const getRoom = async (roomCode: string) => {
  const roomRef = ref(getDb(), `rooms/${roomCode}`);
  const snapshot = await get(roomRef);
  return snapshot.exists() ? snapshot.val() : null;
};

/**
 * Starts the game (host only)
 * @param roomCode - room code
 * @param subjectOrder - array of player UIDs in subject order
 */
export const startGame = async (roomCode: string, subjectOrder: string[]): Promise<void> => {
  // Use transaction to prevent race condition with concurrent joins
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
        reject(new Error('Transaction failed'));
      }
    }).catch(reject);
  });
};

/**
 * Removes a player from the room (host only, lobby phase only)
 * @param roomCode - room code
 * @param playerUid - UID of player to remove
 */
export const kickPlayer = async (roomCode: string, playerUid: string): Promise<void> => {
  await remove(ref(getDb(), `rooms/${roomCode}/players/${playerUid}`));
  await remove(ref(getDb(), `rooms/${roomCode}/presence/${playerUid}`));
};
