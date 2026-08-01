// Question types from spec file 07

export interface Question {
  id: string;
  category: string;
  text: string;
  options: string[];
}

export type QuestionCategory = 
  | "Fears"
  | "Guilty Pleasures"
  | "Secret Opinions"
  | "Habits"
  | "Social"
  | "Choices";

export interface SubjectAnswers {
  [questionId: string]: number; // index into that question's options array, 0-3
}

export interface Guess {
  selectedOptionIndex: number; // 0-3
  submittedAt: number; // server timestamp
}
