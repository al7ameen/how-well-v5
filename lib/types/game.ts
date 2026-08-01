// Game state types from spec files 06, 08, and 09

export type GamePhase =
  | "lobby"
  | "subject_selecting_questions"
  | "subject_answering"
  | "subject_locked_waiting"
  | "guessing"
  | "revealing"
  | "scare"
  | "round_results"
  | "final_leaderboard";

export interface GameState {
  phase: GamePhase;
  currentSubjectUid: string;
  subjectOrder: string[];
  currentRoundIndex: number;
  currentQuestionIndex: number; // 0-4 within a round
  roundQuestionIds: string[];
  subjectAnswers: { [questionId: string]: number };
  mood: number; // 0-100
  scareFiredThisRound: boolean;
}

export interface RoundResults {
  subjectUid: string;
  finalMood: number;
  pointsAwarded: { [uid: string]: number };
  roundAwards: Award[];
}

export interface Award {
  type: "best_guesser" | "most_wrong" | "mood_saver" | "champion" | "best_friend" | "wildcard";
  recipientUid: string;
  description: string;
}

export type MoodBand = "happy" | "uneasy" | "hurt" | "scared";

export const MOOD_BANDS: { [key: number]: MoodBand } = {
  65: "happy",
  40: "uneasy",
  20: "hurt",
  0: "scared",
};
