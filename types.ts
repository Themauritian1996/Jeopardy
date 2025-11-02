
export interface Media {
  type: 'image' | 'video';
  url: string;
}

export interface Question {
  id: string;
  points: number;
  question: string;
  answer: string;
  media?: Media;
}

export interface Category {
  title: string;
  questions: Question[];
}

export interface Team {
  name: string;
  score: number;
}

export enum GamePhase {
  SELECTING,
  QUESTION_OPEN,
  REBUTTAL,
}
