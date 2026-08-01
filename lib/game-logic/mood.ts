import { MoodBand } from "../types/game";

// Mood and scoring logic from spec file 08

/**
 * Gets the mood band for a given mood value
 */
export const getMoodBand = (mood: number): MoodBand => {
  if (mood >= 65) return "happy";
  if (mood >= 40) return "uneasy";
  if (mood >= 20) return "hurt";
  return "scared";
};

/**
 * Clamps a value between min and max
 */
export const clamp = (value: number, min: number, max: number): number => {
  return Math.min(Math.max(value, min), max);
};

/**
 * Calculates the mood ceiling for the current round
 * After a scare has fired, mood can only recover up to 64 (top of Uneasy band)
 */
export const getMoodCeiling = (scareFiredThisRound: boolean): number => {
  return scareFiredThisRound ? 64 : 100;
};

/**
 * Applies a mood change for a single guess
 * @param currentMood - current mood value (0-100)
 * @param isCorrect - whether the guess was correct
 * @param scareFiredThisRound - whether a scare has already fired this round
 * @returns new mood value
 */
export const applyMoodChange = (
  currentMood: number,
  isCorrect: boolean,
  scareFiredThisRound: boolean
): number => {
  const delta = isCorrect ? 8 : -15;
  const ceiling = getMoodCeiling(scareFiredThisRound);
  return clamp(currentMood + delta, 0, ceiling);
};

/**
 * Checks if a scare should trigger based on mood change
 * @param newMood - the mood value after updates
 * @param scareFiredThisRound - whether a scare has already fired this round
 * @returns true if scare should trigger
 */
export const shouldTriggerScare = (
  newMood: number,
  scareFiredThisRound: boolean
): boolean => {
  return newMood <= 19 && !scareFiredThisRound;
};

/**
 * Calculates score for a correct guess
 * Per spec: correct guess = +100 points
 */
export const getScoreForGuess = (isCorrect: boolean): number => {
  return isCorrect ? 100 : 0;
};

/**
 * Applies multiple mood changes (for multiple guessers on one question)
 * Returns the final mood after all changes
 */
export const applyMultipleMoodChanges = (
  initialMood: number,
  isCorrectArray: boolean[],
  scareFiredThisRound: boolean
): number => {
  let mood = initialMood;
  for (const isCorrect of isCorrectArray) {
    mood = applyMoodChange(mood, isCorrect, scareFiredThisRound);
  }
  return mood;
};

/**
 * Total score earned from multiple guesses
 */
export const getTotalScoreFromGuesses = (isCorrectArray: boolean[]): number => {
  return isCorrectArray.reduce((total, isCorrect) => total + getScoreForGuess(isCorrect), 0);
};
