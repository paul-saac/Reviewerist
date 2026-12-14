export interface Choice {
  id: string;
  text: string;
  isCorrect: boolean;
}

export interface Flashcard {
  id: string;
  question: string;
  /**
   * Unified flashcard model:
   * - choices.length === 1: Standard Q&A flip flashcard (answer is choices[0].text)
   * - choices.length >= 2: Multiple Choice flashcard (each choice has isCorrect flag)
   */
  choices: Choice[];
  createdAt: number;
}

export interface StudySet {
  id: string;
  title: string;
  cards: Flashcard[];
  createdAt: number;
  isStatic?: boolean;
}

export type CardStatus = 'unseen' | 'bad' | 'ok' | 'good1';

export type Rating = 'bad' | 'ok' | 'good';

export type SortOrder = 'oldest' | 'random';

export interface RoundCardItem {
  cardId: string;
  status: CardStatus;
}

export interface RoundState {
  studySetId: string;
  sortOrder: SortOrder;
  /** Card IDs that reached 2nd Good (locked bright-green group on the left) */
  lockedIds: string[];
  /** Remaining cards in queue order; activeQueue[0] is the current active card */
  activeQueue: RoundCardItem[];
  /** All card IDs originally pulled into this round (up to 20) */
  roundCardIds: string[];
}

export interface StudySetProgress {
  masteredCardIds: string[];
  sortOrder: SortOrder;
  activeRound: RoundState | null;
}
