import {
  getMoodBand,
  clamp,
  getMoodCeiling,
  applyMoodChange,
  shouldTriggerScare,
  applyMultipleMoodChanges,
  getTotalScoreFromGuesses,
} from '../mood';

describe('Mood Logic', () => {
  describe('getMoodBand', () => {
    it('returns happy for mood >= 65', () => {
      expect(getMoodBand(65)).toBe('happy');
      expect(getMoodBand(75)).toBe('happy');
      expect(getMoodBand(100)).toBe('happy');
    });

    it('returns uneasy for mood 40-64', () => {
      expect(getMoodBand(40)).toBe('uneasy');
      expect(getMoodBand(50)).toBe('uneasy');
      expect(getMoodBand(64)).toBe('uneasy');
    });

    it('returns hurt for mood 20-39', () => {
      expect(getMoodBand(20)).toBe('hurt');
      expect(getMoodBand(30)).toBe('hurt');
      expect(getMoodBand(39)).toBe('hurt');
    });

    it('returns scared for mood 0-19', () => {
      expect(getMoodBand(0)).toBe('scared');
      expect(getMoodBand(10)).toBe('scared');
      expect(getMoodBand(19)).toBe('scared');
    });
  });

  describe('clamp', () => {
    it('clamps values within range', () => {
      expect(clamp(50, 0, 100)).toBe(50);
      expect(clamp(-10, 0, 100)).toBe(0);
      expect(clamp(150, 0, 100)).toBe(100);
    });
  });

  describe('getMoodCeiling', () => {
    it('returns 100 when scare has not fired', () => {
      expect(getMoodCeiling(false)).toBe(100);
    });

    it('returns 64 when scare has fired', () => {
      expect(getMoodCeiling(true)).toBe(64);
    });
  });

  describe('applyMoodChange', () => {
    it('adds 8 for correct guess', () => {
      expect(applyMoodChange(50, true, false)).toBe(58);
    });

    it('subtracts 15 for wrong guess', () => {
      expect(applyMoodChange(50, false, false)).toBe(35);
    });

    it('clamps at 0 minimum', () => {
      expect(applyMoodChange(10, false, false)).toBe(0);
    });

    it('clamps at ceiling when scare has fired', () => {
      expect(applyMoodChange(60, true, true)).toBe(64);
    });

    it('clamps at 100 maximum when scare has not fired', () => {
      expect(applyMoodChange(95, true, false)).toBe(100);
    });
  });

  describe('shouldTriggerScare', () => {
    it('triggers scare when mood <= 19 and scare has not fired', () => {
      expect(shouldTriggerScare(19, false)).toBe(true);
      expect(shouldTriggerScare(10, false)).toBe(true);
      expect(shouldTriggerScare(0, false)).toBe(true);
    });

    it('does not trigger scare when mood > 19', () => {
      expect(shouldTriggerScare(20, false)).toBe(false);
      expect(shouldTriggerScare(50, false)).toBe(false);
    });

    it('does not trigger scare when scare has already fired', () => {
      expect(shouldTriggerScare(10, true)).toBe(false);
      expect(shouldTriggerScare(0, true)).toBe(false);
    });
  });

  describe('applyMultipleMoodChanges', () => {
    it('applies multiple changes correctly', () => {
      // Test case from spec: Round starts at 75
      // Q1: 2 guessers, both wrong -> 75 - 15 - 15 = 45
      const result = applyMultipleMoodChanges(75, [false, false], false);
      expect(result).toBe(45);
    });

    it('handles mixed correct/wrong guesses', () => {
      // Q2: 2 guessers, one right one wrong -> 45 + 8 = 53, then 53 - 15 = 38
      const result = applyMultipleMoodChanges(45, [true, false], false);
      expect(result).toBe(38);
    });

    it('respects mood ceiling after scare', () => {
      // After scare, mood should be capped at 64
      const result = applyMultipleMoodChanges(50, [true, true, true], true);
      expect(result).toBe(64); // 50 + 8 + 8 + 8 = 74, but capped at 64
    });
  });

  describe('getTotalScoreFromGuesses', () => {
    it('returns 100 for each correct guess', () => {
      expect(getTotalScoreFromGuesses([true, true])).toBe(200);
      expect(getTotalScoreFromGuesses([true])).toBe(100);
    });

    it('returns 0 for wrong guesses', () => {
      expect(getTotalScoreFromGuesses([false, false])).toBe(0);
    });

    it('handles mixed results', () => {
      expect(getTotalScoreFromGuesses([true, false, true])).toBe(200);
    });
  });
});

describe('Worked Example from Spec', () => {
  it('matches the exact worked example from spec file 08', () => {
    let mood = 75;
    let scareFiredThisRound = false;

    // Q1: 2 guessers, both wrong. mood = 75 - 15 - 15 = 45 (Uneasy band)
    mood = applyMultipleMoodChanges(mood, [false, false], scareFiredThisRound);
    expect(mood).toBe(45);
    expect(getMoodBand(mood)).toBe('uneasy');

    // Q2: 2 guessers, one right one wrong. mood = 45 + 8 = 53, then 53 - 15 = 38 (Hurt band)
    mood = applyMultipleMoodChanges(mood, [true, false], scareFiredThisRound);
    expect(mood).toBe(38);
    expect(getMoodBand(mood)).toBe('hurt');

    // Q3: 2 guessers, both wrong. mood = 38 - 15 - 15 = 8. This crosses into Scared (0-19). Scare fires.
    mood = applyMultipleMoodChanges(mood, [false, false], scareFiredThisRound);
    expect(mood).toBe(8);
    expect(getMoodBand(mood)).toBe('scared');
    expect(shouldTriggerScare(mood, scareFiredThisRound)).toBe(true);
    scareFiredThisRound = true; // Scare now fired

    // Q4: 2 guessers, both right. mood = 8 + 8 + 8 = 24 (Hurt band)
    mood = applyMultipleMoodChanges(mood, [true, true], scareFiredThisRound);
    expect(mood).toBe(24);
    expect(getMoodBand(mood)).toBe('hurt');

    // Q5: 2 guessers, both right. mood = 24 + 8 + 8 = 40 (Uneasy band, right at the boundary)
    mood = applyMultipleMoodChanges(mood, [true, true], scareFiredThisRound);
    expect(mood).toBe(40);
    expect(getMoodBand(mood)).toBe('uneasy');
  });
});
