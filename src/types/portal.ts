export type InterestCategory = 'tech' | 'science' | 'business' | 'world' | 'culture';

export interface InterestMeta {
  id: InterestCategory;
  label: string;
  description: string;
}

export interface UserProfile {
  name: string;
  birthDate: string; // YYYY-MM-DD
  interests: InterestCategory[];
  updatedAt: string;
}

export interface ZodiacInfo {
  id: string;
  nameRu: string;
  symbol: string;
  element: string;
  dateRange: string;
}

export interface Habit {
  id: string;
  title: string;
  createdAt: string;
}

export type HabitLogs = Record<string, string[]>;

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  url: string;
  source: string;
  sourceId: string;
  category: InterestCategory;
  publishedAt: string;
  isFallback?: boolean;
}

export interface FeedbackEntry {
  articleId: string;
  title: string;
  category: InterestCategory;
  source: string;
  vote: 'like' | 'dislike';
  timestamp: string;
}

export interface AdaptationState {
  topicWeights: Record<InterestCategory, number>;
  sourceWeights: Record<string, number>;
  feedbackHistory: FeedbackEntry[];
  lastUpdated: string | null;
}

export interface RankedArticle extends NewsArticle {
  score: number;
  reasons: string[];
  userVote?: 'like' | 'dislike';
}

export interface TarotCard {
  id: string;
  name: string;
  arcana: string;
  keywords: string[];
  uprightMeaning: string;
  reversedMeaning: string;
  advice: string;
}

export interface TarotDrawRecord {
  cardId: string;
  reversed: boolean;
  drawnAt: string;
}

export interface DiceRollRecord {
  value: number;
  rolledAt: string;
  rollCount: number;
}

export interface EntertainmentState {
  tarotByDate: Record<string, TarotDrawRecord>;
  diceByDate: Record<string, DiceRollRecord>;
}
