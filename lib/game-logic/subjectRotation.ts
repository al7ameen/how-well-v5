import { Player } from "../types/room";

// Subject rotation logic from spec files 06 and 08

/**
 * Computes the subject order for a game session
 * Uses join order for predictability (as recommended in spec)
 * @param players - map of uid to player objects
 * @returns array of uids in subject order
 */
export const computeSubjectOrder = (players: { [uid: string]: Player }): string[] => {
  return Object.entries(players)
    .sort(([, a], [, b]) => a.joinedAt - b.joinedAt)
    .map(([uid]) => uid);
};

/**
 * Gets the next subject uid
 * @param subjectOrder - array of uids in subject order
 * @param currentRoundIndex - current round index (0-based)
 * @returns uid of next subject, or undefined if all have been subject
 */
export const getNextSubjectUid = (
  subjectOrder: string[],
  currentRoundIndex: number
): string | undefined => {
  const nextIndex = currentRoundIndex + 1;
  if (nextIndex >= subjectOrder.length) {
    return undefined; // all players have been subject
  }
  return subjectOrder[nextIndex];
};

/**
 * Gets the current subject uid for a given round index
 * @param subjectOrder - array of uids in subject order
 * @param roundIndex - round index (0-based)
 * @returns uid of subject for this round
 */
export const getSubjectUidForRound = (
  subjectOrder: string[],
  roundIndex: number
): string => {
  return subjectOrder[roundIndex];
};

/**
 * Checks if all players have been subject
 * @param players - map of uid to player objects
 * @returns true if all players have hasBeenSubject = true
 */
export const allPlayersHaveBeenSubject = (players: { [uid: string]: Player }): boolean => {
  return Object.values(players).every(player => player.hasBeenSubject);
};

/**
 * Gets the first player who hasn't been subject yet
 * @param players - map of uid to player objects
 * @returns uid of next subject, or undefined if all have been subject
 */
export const getFirstUnplayedSubject = (players: { [uid: string]: Player }): string | undefined => {
  const unplayed = Object.entries(players).find(([, player]) => !player.hasBeenSubject);
  return unplayed ? unplayed[0] : undefined;
};
