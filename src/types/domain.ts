export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedThemeMode = 'light' | 'dark';
export type TextSizePreset = 'small' | 'medium' | 'large';
export type EnglishAccent = 'en-US' | 'en-GB';

export type LearningStatus = 'new' | 'learning' | 'review' | 'mastered';
export type ProficiencyLevel =
  | 'Beginner'
  | 'Elementary'
  | 'Intermediate'
  | 'Upper Intermediate'
  | 'Advanced';

export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';
export type SessionType = 'vocabulary' | 'flashcard' | 'review';

export interface VocabularyCategory {
  id: number;
  name: string;
  description: string;
  isCustom: boolean;
  createdAt: string;
}

export interface VocabularyWord {
  id: number;
  word: string;
  phonetic: string;
  meaning: string;
  definition: string;
  partOfSpeech: string;
  example: string;
  synonyms: string[];
  antonyms: string[];
  wordFamily: string[];
  collocations: string[];
  categoryId: number | null;
  categoryName?: string;
  level: ProficiencyLevel;
  isFavorite: boolean;
  learningStatus: LearningStatus;
  notes: string;
  audioUri?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewHistoryEntry {
  id: number;
  wordId: number;
  rating: ReviewRating;
  reviewDate: string;
  nextReviewDate: string;
  intervalDays: number;
}

export interface StudySession {
  id: number;
  sessionType: SessionType;
  duration: number; // seconds
  wordsLearned: number;
  correctAnswers: number;
  incorrectAnswers: number;
  createdAt: string;
}

export interface AppSettings {
  id: number;
  dailyGoal: number; // minutes
  dailyWordGoal: number;
  pronunciationAccent: EnglishAccent;
  themeMode: ThemeMode;
  reminderEnabled: boolean;
  reminderTime: string; // HH:mm
  textSize: TextSizePreset;
  hasCompletedOnboarding: boolean;
  appLanguage: 'en' | 'vi';
  nativeLanguage: 'vi' | 'en';
  learningLevel: ProficiencyLevel;
}
