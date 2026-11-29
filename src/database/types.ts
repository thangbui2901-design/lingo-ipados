import type { EditorialArtworkKind } from '@/components/motion';
import type { EditorialWordRecord } from '@/data/editorialStarterData';
import type {
  AppSettings,
  LearningStatus,
  ProficiencyLevel,
  ReviewHistoryEntry,
  ReviewRating,
  SessionType,
  StudySession,
  VocabularyCategory,
} from '@/types';

export interface NotificationPrefs {
  dailyReminder: boolean;
  reviewReminder: boolean;
  streakReminder: boolean;
}

export interface CreateWordInput {
  word: string;
  phonetic: string;
  partOfSpeech: string;
  meaning: string;
  definition: string;
  example: string;
  synonyms?: string[];
  antonyms?: string[];
  wordFamily?: string[];
  collocations?: string[];
  categoryId: number | null;
  level: ProficiencyLevel;
  notes?: string;
  audioUri?: string | null;
  artwork?: EditorialArtworkKind;
}

export interface UpdateWordInput {
  word?: string;
  phonetic?: string;
  partOfSpeech?: string;
  meaning?: string;
  definition?: string;
  example?: string;
  synonyms?: string[];
  antonyms?: string[];
  wordFamily?: string[];
  collocations?: string[];
  categoryId?: number | null;
  level?: ProficiencyLevel;
  notes?: string;
  audioUri?: string | null;
}

export interface RecordReviewInput {
  wordId: number;
  rating: ReviewRating;
  nextStatus: LearningStatus;
  intervalDays: number;
  nextReviewDate: string;
}

export interface RecordSessionInput {
  sessionType: SessionType;
  duration: number;
  wordsLearned?: number;
  correctAnswers?: number;
  incorrectAnswers?: number;
}

export interface LingoDatabaseSnapshot {
  words: EditorialWordRecord[];
  categories: VocabularyCategory[];
  reviewHistory: ReviewHistoryEntry[];
  studySessions: StudySession[];
  settings: AppSettings;
  notificationPrefs: NotificationPrefs;
  savedQuoteIds: string[];
  schemaVersion: number;
  storageBackend: 'sqlite' | 'web-local-storage';
}

export interface LingoRepository {
  initialize(): Promise<LingoDatabaseSnapshot>;
  createCategory(name: string, description?: string): Promise<VocabularyCategory>;
  deleteCategory(categoryId: number): Promise<void>;
  createWord(input: CreateWordInput): Promise<EditorialWordRecord>;
  updateWord(wordId: number, patch: UpdateWordInput): Promise<EditorialWordRecord | null>;
  deleteWord(wordId: number): Promise<void>;
  toggleFavoriteWord(wordId: number): Promise<boolean>;
  updateWordStatus(wordId: number, status: LearningStatus): Promise<void>;
  updateWordNote(wordId: number, note: string): Promise<void>;
  recordReview(input: RecordReviewInput): Promise<ReviewHistoryEntry>;
  recordStudySession(input: RecordSessionInput): Promise<StudySession>;
  updateSettings(patch: Partial<AppSettings>): Promise<void>;
  updateNotificationPrefs(patch: Partial<NotificationPrefs>): Promise<void>;
  setSavedQuoteIds(ids: string[]): Promise<void>;
  resetLearningProgress(): Promise<LingoDatabaseSnapshot>;
  deleteAllAppData(): Promise<LingoDatabaseSnapshot>;
  restoreFromArchive(
    archive: Pick<
      LingoDatabaseSnapshot,
      | 'categories'
      | 'words'
      | 'reviewHistory'
      | 'studySessions'
      | 'settings'
      | 'notificationPrefs'
      | 'savedQuoteIds'
    >
  ): Promise<LingoDatabaseSnapshot>;
}
