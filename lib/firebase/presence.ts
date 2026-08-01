import { ref, set, onDisconnect, serverTimestamp } from 'firebase/database';
import { getFirebase } from './client';
import { Presence } from '../types/room';

// Helper to get db and throw if not initialized
const getDb = () => {
  const firebase = getFirebase();
  if (!firebase || !firebase.db) throw new Error('Firebase not initialized');
  return firebase.db;
};

/**
 * Sets up presence tracking for a player
 * @param roomCode - room code
 * @param playerUid - Firebase auth UID of the player
 */
export const setupPresence = (roomCode: string, playerUid: string): void => {
  const presenceRef = ref(getDb(), `rooms/${roomCode}/presence/${playerUid}`);
  const playerConnectionStateRef = ref(getDb(), `rooms/${roomCode}/players/${playerUid}/connectionState`);

  // Set initial presence
  const presenceData: Presence = {
    online: true,
    lastSeen: Date.now(),
  };

  set(presenceRef, presenceData);
  set(playerConnectionStateRef, 'online');

  // Set up onDisconnect handler
  // This will fire even if the client disconnects ungracefully
  onDisconnect(presenceRef).set({
    online: false,
    lastSeen: serverTimestamp(),
  });

  onDisconnect(playerConnectionStateRef).set('offline');
};

/**
 * Updates presence to online (for reconnection)
 * @param roomCode - room code
 * @param playerUid - Firebase auth UID of the player
 */
export const updatePresenceOnline = (roomCode: string, playerUid: string): void => {
  const presenceRef = ref(getDb(), `rooms/${roomCode}/presence/${playerUid}`);
  const playerConnectionStateRef = ref(getDb(), `rooms/${roomCode}/players/${playerUid}/connectionState`);

  set(presenceRef, {
    online: true,
    lastSeen: Date.now(),
  });

  set(playerConnectionStateRef, 'online');

  // Re-establish onDisconnect handler after reconnect
  onDisconnect(presenceRef).set({
    online: false,
    lastSeen: serverTimestamp(),
  });

  onDisconnect(playerConnectionStateRef).set('offline');
};

/**
 * Cleans up presence when a player leaves the room
 * @param roomCode - room code
 * @param playerUid - Firebase auth UID of the player
 */
export const cleanupPresence = (roomCode: string, playerUid: string): void => {
  const presenceRef = ref(getDb(), `rooms/${roomCode}/presence/${playerUid}`);
  const playerConnectionStateRef = ref(getDb(), `rooms/${roomCode}/players/${playerUid}/connectionState`);

  // Cancel the onDisconnect handler by setting a new value
  onDisconnect(presenceRef).cancel();
  onDisconnect(playerConnectionStateRef).cancel();

  // Remove presence data
  set(presenceRef, null);
};
