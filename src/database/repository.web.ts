import {
  DEFAULT_SETTINGS,
  type EditorialWordRecord,
} from '@/data/editorialStarterData';
import { SEED_CATEGORIES, SEED_VOCABULARY_WORDS } from '@/data/seedVocabulary';
import type {
  AppSettings,
  LearningStatus,
  ReviewHistoryEntry,
  StudySession,
  VocabularyCategory,
} from '@/types';
import { CURRENT_SCHEMA_VERSION } from './schema';
import type {
  CreateWordInput,
  LingoDatabaseSnapshot,
  LingoRepository,
  NotificationPrefs,
  RecordReviewInput,
  RecordSessionInput,
  UpdateWordInput,
} from './types';

const STORAGE_KEY = 'lingo_local_database_v2';

interface WebPersistedPayload {
  schemaVersion: number;
  seeded: boolean;
  nextId: number;
  categories: VocabularyCategory[];
  words: EditorialWordRecord[];
  reviewHistory: ReviewHistoryEntry[];
  studySessions: StudySession[];
  settings: AppSettings;
  notificationPrefs: NotificationPrefs;
  savedQuoteIds: string[];
}

function buildFreshPayload(): WebPersistedPayload {
  const now = new Date().toISOString();
  const categories: VocabularyCategory[] = SEED_CATEGORIES.map((c) => ({
    id: c.id,
    name: c.name,
    description: c.description,
    isCustom: false,
    createdAt: now,
  }));

  const categoryNameById = new Map(categories.map((c) => [c.id, c.name]));

  const words: EditorialWordRecord[] = SEED_VOCABULARY_WORDS.map((w, idx) => ({
    id: idx + 1,
    word: w.word,
    phonetic: w.phonetic,
    meaning: w.meaning,
    definition: w.definition,
    partOfSpeech: w.partOfSpeech,
    example: w.example,
    synonyms: [...w.synonyms],
    antonyms: [...w.antonyms],
    wordFamily: [...w.wordFamily],
    collocations: [...w.collocations],
    categoryId: w.categoryId,
    categoryName: categoryNameById.get(w.categoryId) ?? 'Daily Life',
    level: w.level,
    isFavorite: false,
    learningStatus: 'new',
    notes: '',
    audioUri: null,
    artwork: w.artwork,
    createdAt: now,
    updatedAt: now,
  }));

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    seeded: true,
    nextId: 5000,
    categories,
    words,
    reviewHistory: [],
    studySessions: [],
    settings: { ...DEFAULT_SETTINGS },
    notificationPrefs: {
      dailyReminder: true,
      reviewReminder: true,
      streakReminder: false,
    },
    savedQuoteIds: [],
  };
}

let memoryStore: WebPersistedPayload | null = null;

function loadStore(): WebPersistedPayload {
  if (memoryStore) return memoryStore;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      // Seamlessly migrate from v1 storage if present
      const raw =
        window.localStorage.getItem(STORAGE_KEY) ??
        window.localStorage.getItem('lingo_local_database_v1');
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<WebPersistedPayload>;
        if (parsed && parsed.seeded && Array.isArray(parsed.words)) {
          memoryStore = {
            ...buildFreshPayload(),
            ...parsed,
            schemaVersion: CURRENT_SCHEMA_VERSION,
            settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
          };
          saveStore(memoryStore);
          return memoryStore;
        }
      }
    }
  } catch {
    // Fallback cleanly to fresh seeded store
  }

  memoryStore = buildFreshPayload();
  saveStore(memoryStore);
  return memoryStore;
}

function saveStore(payload: WebPersistedPayload): void {
  memoryStore = payload;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    }
  } catch {
    // Ignore storage quota errors in restricted web previews
  }
}

function toSnapshot(store: WebPersistedPayload): LingoDatabaseSnapshot {
  return {
    words: store.words,
    categories: store.categories,
    reviewHistory: store.reviewHistory,
    studySessions: store.studySessions,
    settings: store.settings,
    notificationPrefs: store.notificationPrefs,
    savedQuoteIds: store.savedQuoteIds,
    schemaVersion: store.schemaVersion,
    storageBackend: 'web-local-storage',
  };
}

export const lingoRepository: LingoRepository = {
  async initialize() {
    return toSnapshot(loadStore());
  },

  async createCategory(name: string, description = '') {
    const store = loadStore();
    const now = new Date().toISOString();
    const created: VocabularyCategory = {
      id: store.nextId++,
      name: name.trim(),
      description: description.trim(),
      isCustom: true,
      createdAt: now,
    };
    store.categories = [...store.categories, created];
    saveStore(store);
    return created;
  },

  async deleteCategory(categoryId: number) {
    const store = loadStore();
    const target = store.categories.find((c) => c.id === categoryId);
    const removedWordIds = new Set(
      store.words
        .filter(
          (w) =>
            w.categoryId === categoryId ||
            (target !== undefined && w.categoryName === target.name)
        )
        .map((w) => w.id)
    );
    store.words = store.words.filter((w) => !removedWordIds.has(w.id));
    store.reviewHistory = store.reviewHistory.filter(
      (r) => !removedWordIds.has(r.wordId)
    );
    store.categories = store.categories.filter((c) => c.id !== categoryId);
    saveStore(store);
  },

  async createWord(input: CreateWordInput) {
    const store = loadStore();
    const now = new Date().toISOString();
    const catName =
      store.categories.find((c) => c.id === input.categoryId)?.name ??
      'Daily Life';
    const created: EditorialWordRecord = {
      id: store.nextId++,
      word: input.word.trim(),
      phonetic: input.phonetic.trim(),
      meaning: input.meaning.trim(),
      definition: input.definition.trim(),
      partOfSpeech: input.partOfSpeech.trim(),
      example: input.example.trim(),
      synonyms: input.synonyms ?? [],
      antonyms: input.antonyms ?? [],
      wordFamily: input.wordFamily ?? [],
      collocations: input.collocations ?? [],
      categoryId: input.categoryId,
      categoryName: catName,
      level: input.level,
      isFavorite: false,
      learningStatus: 'new',
      notes: input.notes?.trim() ?? '',
      audioUri: input.audioUri ?? null,
      artwork: input.artwork ?? 'library',
      createdAt: now,
      updatedAt: now,
    };
    store.words = [created, ...store.words];
    saveStore(store);
    return created;
  },

  async updateWord(wordId: number, patch: UpdateWordInput) {
    const store = loadStore();
    const now = new Date().toISOString();
    let updatedRecord: EditorialWordRecord | null = null;
    store.words = store.words.map((w) => {
      if (w.id !== wordId) return w;
      const nextCategoryId =
        patch.categoryId !== undefined ? patch.categoryId : w.categoryId;
      const nextCategoryName =
        store.categories.find((c) => c.id === nextCategoryId)?.name ??
        w.categoryName;
      updatedRecord = {
        ...w,
        word: patch.word !== undefined ? patch.word.trim() : w.word,
        phonetic:
          patch.phonetic !== undefined ? patch.phonetic.trim() : w.phonetic,
        partOfSpeech:
          patch.partOfSpeech !== undefined
            ? patch.partOfSpeech.trim()
            : w.partOfSpeech,
        meaning: patch.meaning !== undefined ? patch.meaning.trim() : w.meaning,
        definition:
          patch.definition !== undefined
            ? patch.definition.trim()
            : w.definition,
        example: patch.example !== undefined ? patch.example.trim() : w.example,
        synonyms: patch.synonyms ?? w.synonyms,
        antonyms: patch.antonyms ?? w.antonyms,
        wordFamily: patch.wordFamily ?? w.wordFamily,
        collocations: patch.collocations ?? w.collocations,
        categoryId: nextCategoryId,
        categoryName: nextCategoryName,
        level: patch.level ?? w.level,
        notes: patch.notes !== undefined ? patch.notes : w.notes,
        audioUri: patch.audioUri !== undefined ? patch.audioUri : w.audioUri,
        updatedAt: now,
      };
      return updatedRecord;
    });
    saveStore(store);
    return updatedRecord;
  },

  async deleteWord(wordId: number) {
    const store = loadStore();
    store.words = store.words.filter((w) => w.id !== wordId);
    store.reviewHistory = store.reviewHistory.filter((r) => r.wordId !== wordId);
    saveStore(store);
  },

  async toggleFavoriteWord(wordId: number) {
    const store = loadStore();
    let nextVal = false;
    store.words = store.words.map((w) => {
      if (w.id !== wordId) return w;
      nextVal = !w.isFavorite;
      return { ...w, isFavorite: nextVal, updatedAt: new Date().toISOString() };
    });
    saveStore(store);
    return nextVal;
  },

  async updateWordStatus(wordId: number, status: LearningStatus) {
    const store = loadStore();
    store.words = store.words.map((w) =>
      w.id === wordId
        ? { ...w, learningStatus: status, updatedAt: new Date().toISOString() }
        : w
    );
    saveStore(store);
  },

  async updateWordNote(wordId: number, note: string) {
    const store = loadStore();
    store.words = store.words.map((w) =>
      w.id === wordId
        ? { ...w, notes: note, updatedAt: new Date().toISOString() }
        : w
    );
    saveStore(store);
  },

  async recordReview(input: RecordReviewInput) {
    const store = loadStore();
    const now = new Date().toISOString();
    const entry: ReviewHistoryEntry = {
      id: store.nextId++,
      wordId: input.wordId,
      rating: input.rating,
      reviewDate: now,
      nextReviewDate: input.nextReviewDate,
      intervalDays: input.intervalDays,
    };
    store.reviewHistory = [entry, ...store.reviewHistory];
    store.words = store.words.map((w) =>
      w.id === input.wordId
        ? { ...w, learningStatus: input.nextStatus, updatedAt: now }
        : w
    );
    saveStore(store);
    return entry;
  },

  async recordStudySession(input: RecordSessionInput) {
    const store = loadStore();
    const created: StudySession = {
      id: store.nextId++,
      sessionType: input.sessionType,
      duration: Math.max(0, Math.round(input.duration)),
      wordsLearned: input.wordsLearned ?? 0,
      correctAnswers: input.correctAnswers ?? 0,
      incorrectAnswers: input.incorrectAnswers ?? 0,
      createdAt: new Date().toISOString(),
    };
    store.studySessions = [created, ...store.studySessions];
    saveStore(store);
    return created;
  },

  async updateSettings(patch: Partial<AppSettings>) {
    const store = loadStore();
    store.settings = { ...store.settings, ...patch };
    saveStore(store);
  },

  async updateNotificationPrefs(patch: Partial<NotificationPrefs>) {
    const store = loadStore();
    store.notificationPrefs = { ...store.notificationPrefs, ...patch };
    saveStore(store);
  },

  async setSavedQuoteIds(ids: string[]) {
    const store = loadStore();
    store.savedQuoteIds = ids;
    saveStore(store);
  },

  async resetLearningProgress() {
    const store = loadStore();
    const now = new Date().toISOString();
    store.words = store.words.map((w) => ({
      ...w,
      isFavorite: false,
      learningStatus: 'new',
      notes: '',
      updatedAt: now,
    }));
    store.reviewHistory = [];
    store.studySessions = [];
    store.savedQuoteIds = [];
    saveStore(store);
    return toSnapshot(store);
  },

  async deleteAllAppData() {
    const fresh = buildFreshPayload();
    saveStore(fresh);
    return toSnapshot(fresh);
  },

  async restoreFromArchive(archive) {
    const restored: WebPersistedPayload = {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      seeded: true,
      nextId: 10000,
      categories: archive.categories ?? [],
      words: archive.words ?? [],
      reviewHistory: archive.reviewHistory ?? [],
      studySessions: archive.studySessions ?? [],
      settings: { ...DEFAULT_SETTINGS, ...(archive.settings ?? {}) },
      notificationPrefs: archive.notificationPrefs ?? {
        dailyReminder: true,
        reviewReminder: true,
        streakReminder: false,
      },
      savedQuoteIds: archive.savedQuoteIds ?? [],
    };
    saveStore(restored);
    return toSnapshot(restored);
  },
};
