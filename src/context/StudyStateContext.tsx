import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';

import {
  DAILY_QUOTES,
  DEFAULT_SETTINGS,
  type EditorialQuote,
  type EditorialWordRecord,
} from '@/data/editorialStarterData';
import {
  lingoRepository,
  type LingoDatabaseSnapshot,
  type NotificationPrefs,
  type UpdateWordInput,
} from '@/database';
import { useTheme } from '@/theme';
import { syncHomeScreenWidgets } from '@/widgets/syncWidgets';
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

export interface DailyActivityPoint {
  dateKey: string;
  label: string;
  minutes: number;
  isToday: boolean;
}

export interface StudyStateContextValue {
  isReady: boolean;
  dbError: string | null;
  schemaVersion: number;
  storageBackend: 'sqlite' | 'web-local-storage';
  words: EditorialWordRecord[];
  categories: VocabularyCategory[];
  reviewHistory: ReviewHistoryEntry[];
  studySessions: StudySession[];
  settings: AppSettings;
  notificationPrefs: NotificationPrefs;
  dailyQuote: EditorialQuote;
  savedQuoteIds: string[];
  sessionMinutesStudied: number;
  currentStreakDays: number;
  weeklyActivity: DailyActivityPoint[];
  recentWordIds: number[];
  wordOfTheDay: EditorialWordRecord | null;
  masteredCount: number;
  reviewDueCount: number;
  favoriteCount: number;
  toggleFavoriteWord: (wordId: number) => void;
  setWordStatus: (wordId: number, status: LearningStatus) => void;
  updateWordNote: (wordId: number, note: string) => void;
  addNewWord: (input: {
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
    categoryName: string;
    level: ProficiencyLevel;
    notes?: string;
  }) => Promise<{ ok: boolean; error?: string; created?: EditorialWordRecord }>;
  editWord: (
    wordId: number,
    patch: UpdateWordInput
  ) => Promise<EditorialWordRecord | null>;
  removeWord: (wordId: number) => Promise<void>;
  addCustomCategory: (
    name: string,
    description?: string
  ) => Promise<{ ok: boolean; error?: string; created?: VocabularyCategory }>;
  removeCategory: (categoryId: number) => Promise<void>;
  warpEntranceSeq: number;
  triggerWarpEntrance: () => void;
  pendingOpenBookId: number | null;
  setPendingOpenBookId: (bookId: number | null) => void;
  recordWordReview: (wordId: number, rating: ReviewRating) => Promise<void>;
  toggleSaveQuote: (quoteId: string) => void;
  recordStudySession: (
    sessionType: SessionType,
    durationSec: number,
    stats?: { wordsLearned?: number; correctAnswers?: number; incorrectAnswers?: number }
  ) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  updateNotificationPrefs: (patch: Partial<NotificationPrefs>) => void;
  resetLearningProgress: () => Promise<void>;
  deleteAllAppData: () => Promise<void>;
  restoreBackupArchive: (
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
  ) => Promise<void>;
}

const StudyStateContext = createContext<StudyStateContextValue | null>(null);

function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getShortWeekday(date: Date): string {
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()] ?? '';
}

function computeSpacedSchedule(
  rating: ReviewRating,
  previousInterval: number
): { intervalDays: number; nextStatus: LearningStatus; nextReviewDate: string } {
  let intervalDays = 1;
  let nextStatus: LearningStatus = 'learning';

  if (rating === 'again') {
    intervalDays = 0;
    nextStatus = 'review';
  } else if (rating === 'hard') {
    intervalDays = Math.max(1, Math.round(previousInterval * 1.2));
    nextStatus = 'review';
  } else if (rating === 'good') {
    intervalDays = previousInterval <= 1 ? 3 : Math.round(previousInterval * 2.1);
    nextStatus = intervalDays >= 6 ? 'mastered' : 'learning';
  } else {
    intervalDays = previousInterval <= 1 ? 7 : Math.round(previousInterval * 2.8);
    nextStatus = 'mastered';
  }

  const nextDate = new Date();
  nextDate.setDate(nextDate.getDate() + Math.max(1, intervalDays));
  return {
    intervalDays,
    nextStatus,
    nextReviewDate: nextDate.toISOString(),
  };
}

export function StudyStateProvider({ children }: { children: React.ReactNode }) {
  const { setThemeMode, setTextSize } = useTheme();

  const [isReady, setIsReady] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const [schemaVersion, setSchemaVersion] = useState(2);
  const [storageBackend, setStorageBackend] = useState<'sqlite' | 'web-local-storage'>('sqlite');

  const [words, setWords] = useState<EditorialWordRecord[]>([]);
  const [categories, setCategories] = useState<VocabularyCategory[]>([]);
  const [reviewHistory, setReviewHistory] = useState<ReviewHistoryEntry[]>([]);
  const [studySessions, setStudySessions] = useState<StudySession[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPrefs>({
    dailyReminder: true,
    reviewReminder: true,
    streakReminder: false,
  });
  const [savedQuoteIds, setSavedQuoteIds] = useState<string[]>([]);
  const [recentWordIds, setRecentWordIds] = useState<number[]>([]);
  const [warpEntranceSeq, setWarpEntranceSeq] = useState(0);
  const [pendingOpenBookId, setPendingOpenBookId] = useState<number | null>(null);
  const triggerWarpEntrance = useCallback(() => {
    setWarpEntranceSeq((seq) => seq + 1);
  }, []);
  const [todayStartMs] = useState(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  });

  // Keep latest snapshots in refs so CRUD callbacks stay referentially stable
  const wordsRef = useRef(words);
  const categoriesRef = useRef(categories);
  const reviewHistoryRef = useRef(reviewHistory);
  const noteTimersRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    wordsRef.current = words;
  }, [words]);

  useEffect(() => {
    categoriesRef.current = categories;
  }, [categories]);

  useEffect(() => {
    reviewHistoryRef.current = reviewHistory;
  }, [reviewHistory]);

  useEffect(() => {
    const timers = noteTimersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const hydrateSnapshot = useCallback(
    (snapshot: LingoDatabaseSnapshot) => {
      setWords(snapshot.words);
      setCategories(snapshot.categories);
      setReviewHistory(snapshot.reviewHistory);
      setStudySessions(snapshot.studySessions);
      setSettings(snapshot.settings);
      setNotificationPrefs(snapshot.notificationPrefs);
      setSavedQuoteIds(snapshot.savedQuoteIds);
      setSchemaVersion(snapshot.schemaVersion);
      setStorageBackend(snapshot.storageBackend);
      setThemeMode(snapshot.settings.themeMode);
      setTextSize(snapshot.settings.textSize);

      const recentTouchedWords = [...snapshot.words]
        .filter((w) => w.learningStatus !== 'new' || w.isFavorite)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .slice(0, 6)
        .map((w) => w.id);
      setRecentWordIds(recentTouchedWords);
    },
    [setTextSize, setThemeMode]
  );

  useEffect(() => {
    let mounted = true;
    lingoRepository
      .initialize()
      .then((snapshot) => {
        if (!mounted) return;
        hydrateSnapshot(snapshot);
        setIsReady(true);
      })
      .catch((err: unknown) => {
        if (!mounted) return;
        setDbError(
          err instanceof Error
            ? err.message
            : 'Unable to initialize local Lingo database.'
        );
        setIsReady(true);
      });

    return () => {
      mounted = false;
    };
  }, [hydrateSnapshot]);

  const dayOfYearSeed = useMemo(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    return Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  }, []);

  const dailyQuote = DAILY_QUOTES[dayOfYearSeed % DAILY_QUOTES.length];

  const wordOfTheDay = useMemo(() => {
    if (words.length === 0) return null;
    const threeDaysAgo = todayStartMs - 3 * 24 * 60 * 60 * 1000;
    const recentlyReviewedIds = new Set(
      reviewHistory
        .filter((r) => new Date(r.reviewDate).getTime() >= threeDaysAgo)
        .map((r) => r.wordId)
    );
    const freshPool = words.filter(
      (w) => w.learningStatus !== 'mastered' && !recentlyReviewedIds.has(w.id)
    );
    const pool = freshPool.length > 0 ? freshPool : words;
    return pool[dayOfYearSeed % pool.length];
  }, [dayOfYearSeed, reviewHistory, todayStartMs, words]);

  const recordStudySession = useCallback(
    (
      sessionType: SessionType,
      durationSec: number,
      stats?: {
        wordsLearned?: number;
        correctAnswers?: number;
        incorrectAnswers?: number;
      }
    ) => {
      const safeDuration = Math.max(10, Math.round(durationSec));
      lingoRepository
        .recordStudySession({
          sessionType,
          duration: safeDuration,
          wordsLearned: stats?.wordsLearned ?? 0,
          correctAnswers: stats?.correctAnswers ?? 0,
          incorrectAnswers: stats?.incorrectAnswers ?? 0,
        })
        .then((created) => {
          setStudySessions((prev) => [created, ...prev]);
        })
        .catch(() => undefined);
    },
    []
  );

  const toggleFavoriteWord = useCallback((wordId: number) => {
    setWords((prev) =>
      prev.map((item) =>
        item.id === wordId
          ? {
              ...item,
              isFavorite: !item.isFavorite,
              updatedAt: new Date().toISOString(),
            }
          : item
      )
    );
    lingoRepository.toggleFavoriteWord(wordId).catch(() => undefined);
  }, []);

  const setWordStatus = useCallback(
    (wordId: number, status: LearningStatus) => {
      const now = new Date().toISOString();
      setWords((prev) =>
        prev.map((item) =>
          item.id === wordId
            ? { ...item, learningStatus: status, updatedAt: now }
            : item
        )
      );
      setRecentWordIds((prev) =>
        [wordId, ...prev.filter((id) => id !== wordId)].slice(0, 6)
      );
      lingoRepository.updateWordStatus(wordId, status).catch(() => undefined);
      if (status === 'learning' || status === 'mastered') {
        recordStudySession('vocabulary', 60, {
          wordsLearned: status === 'mastered' ? 1 : 0,
        });
      }
    },
    [recordStudySession]
  );

  const updateWordNote = useCallback((wordId: number, note: string) => {
    const now = new Date().toISOString();
    setWords((prev) =>
      prev.map((item) =>
        item.id === wordId ? { ...item, notes: note, updatedAt: now } : item
      )
    );
    // Debounce SQLite disk write so rapid typing never stalls the JS thread
    const existing = noteTimersRef.current.get(wordId);
    if (existing) clearTimeout(existing);
    const timer = setTimeout(() => {
      noteTimersRef.current.delete(wordId);
      lingoRepository.updateWordNote(wordId, note).catch(() => undefined);
    }, 360);
    noteTimersRef.current.set(wordId, timer);
  }, []);

  const addNewWord = useCallback(
    async (input: {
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
      categoryName: string;
      level: ProficiencyLevel;
      notes?: string;
    }) => {
      const normalized = input.word.trim().toLowerCase();
      if (!normalized) {
        return { ok: false, error: 'Please enter an English word.' };
      }
      if (!input.meaning.trim()) {
        return { ok: false, error: 'Please enter the Vietnamese meaning.' };
      }
      const duplicate = wordsRef.current.some(
        (w) => w.word.toLowerCase() === normalized
      );
      if (duplicate) {
        return {
          ok: false,
          error: `"${input.word.trim()}" already exists in your Vocabulary Library.`,
        };
      }

      const currentCats = categoriesRef.current;
      const category = currentCats.find((c) => c.name === input.categoryName);
      try {
        const created = await lingoRepository.createWord({
          word: input.word.trim(),
          phonetic: input.phonetic.trim() || `/${normalized}/`,
          partOfSpeech: input.partOfSpeech.trim() || 'noun',
          meaning: input.meaning.trim(),
          definition: input.definition.trim() || input.meaning.trim(),
          example: input.example.trim(),
          synonyms: input.synonyms ?? [],
          antonyms: input.antonyms ?? [],
          wordFamily: input.wordFamily ?? [],
          collocations: input.collocations ?? [],
          categoryId: category?.id ?? currentCats[0]?.id ?? null,
          level: input.level,
          notes: input.notes?.trim() ?? '',
          artwork: 'library',
        });
        setWords((prev) => [created, ...prev]);
        setRecentWordIds((prev) => [created.id, ...prev].slice(0, 6));
        return { ok: true, created };
      } catch (err: unknown) {
        return {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : 'Could not save word to local database.',
        };
      }
    },
    []
  );

  const editWord = useCallback(
    async (wordId: number, patch: UpdateWordInput) => {
      const updated = await lingoRepository.updateWord(wordId, patch);
      if (updated) {
        setWords((prev) => prev.map((w) => (w.id === wordId ? updated : w)));
      }
      return updated;
    },
    []
  );

  const removeWord = useCallback(async (wordId: number) => {
    await lingoRepository.deleteWord(wordId);
    setWords((prev) => prev.filter((w) => w.id !== wordId));
    setRecentWordIds((prev) => prev.filter((id) => id !== wordId));
  }, []);

  const addCustomCategory = useCallback(
    async (name: string, description = '') => {
      const trimmed = name.trim();
      if (!trimmed) {
        return { ok: false, error: 'Category name cannot be empty.' };
      }
      const exists = categoriesRef.current.some(
        (c) => c.name.toLowerCase() === trimmed.toLowerCase()
      );
      if (exists) {
        return { ok: false, error: `Category "${trimmed}" already exists.` };
      }
      const created = await lingoRepository.createCategory(trimmed, description);
      setCategories((prev) => [...prev, created]);
      return { ok: true, created };
    },
    []
  );

  const removeCategory = useCallback(async (categoryId: number) => {
    const target = categoriesRef.current.find((c) => c.id === categoryId);
    await lingoRepository.deleteCategory(categoryId);
    const removedIds = new Set(
      wordsRef.current
        .filter(
          (w) =>
            w.categoryId === categoryId ||
            (target !== undefined && w.categoryName === target.name)
        )
        .map((w) => w.id)
    );
    setCategories((prev) => prev.filter((c) => c.id !== categoryId));
    setWords((prev) => prev.filter((w) => !removedIds.has(w.id)));
    setReviewHistory((prev) => prev.filter((r) => !removedIds.has(r.wordId)));
    setRecentWordIds((prev) => prev.filter((id) => !removedIds.has(id)));
  }, []);

  const recordWordReview = useCallback(
    async (wordId: number, rating: ReviewRating) => {
      const lastEntry = reviewHistoryRef.current.find(
        (r) => r.wordId === wordId
      );
      const schedule = computeSpacedSchedule(
        rating,
        lastEntry?.intervalDays ?? 1
      );
      const entry = await lingoRepository.recordReview({
        wordId,
        rating,
        nextStatus: schedule.nextStatus,
        intervalDays: schedule.intervalDays,
        nextReviewDate: schedule.nextReviewDate,
      });
      setReviewHistory((prev) => [entry, ...prev]);
      setWords((prev) =>
        prev.map((w) =>
          w.id === wordId
            ? {
                ...w,
                learningStatus: schedule.nextStatus,
                updatedAt: entry.reviewDate,
              }
            : w
        )
      );
      setRecentWordIds((prev) =>
        [wordId, ...prev.filter((id) => id !== wordId)].slice(0, 6)
      );
      recordStudySession('flashcard', 30, {
        wordsLearned: schedule.nextStatus === 'mastered' ? 1 : 0,
        correctAnswers: rating === 'good' || rating === 'easy' ? 1 : 0,
        incorrectAnswers: rating === 'again' ? 1 : 0,
      });
    },
    [recordStudySession]
  );

  const toggleSaveQuote = useCallback((quoteId: string) => {
    setSavedQuoteIds((prev) => {
      const next = prev.includes(quoteId)
        ? prev.filter((id) => id !== quoteId)
        : [...prev, quoteId];
      lingoRepository.setSavedQuoteIds(next).catch(() => undefined);
      return next;
    });
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    lingoRepository.updateSettings(patch).catch(() => undefined);
  }, []);

  const updateNotificationPrefs = useCallback(
    (patch: Partial<NotificationPrefs>) => {
      setNotificationPrefs((prev) => ({ ...prev, ...patch }));
      lingoRepository.updateNotificationPrefs(patch).catch(() => undefined);
    },
    []
  );

  const resetLearningProgress = useCallback(async () => {
    const snapshot = await lingoRepository.resetLearningProgress();
    hydrateSnapshot(snapshot);
  }, [hydrateSnapshot]);

  const deleteAllAppData = useCallback(async () => {
    const snapshot = await lingoRepository.deleteAllAppData();
    hydrateSnapshot(snapshot);
  }, [hydrateSnapshot]);

  const restoreBackupArchive = useCallback(
    async (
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
    ) => {
      const snapshot = await lingoRepository.restoreFromArchive(archive);
      hydrateSnapshot(snapshot);
    },
    [hydrateSnapshot]
  );

  const { sessionMinutesStudied, currentStreakDays, weeklyActivity } = useMemo(() => {
    const secondsByDate = new Map<string, number>();
    for (const s of studySessions) {
      const key = toLocalDateKey(new Date(s.createdAt));
      secondsByDate.set(key, (secondsByDate.get(key) ?? 0) + s.duration);
    }

    const today = new Date();
    const todayKey = toLocalDateKey(today);
    const todaySecs = secondsByDate.get(todayKey) ?? 0;
    const todayMinutes =
      todaySecs > 0 ? Math.max(1, Math.round(todaySecs / 60)) : 0;

    const week: DailyActivityPoint[] = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
      const d = new Date();
      d.setDate(today.getDate() - offset);
      const key = toLocalDateKey(d);
      const secs = secondsByDate.get(key) ?? 0;
      week.push({
        dateKey: key,
        label: offset === 0 ? 'Today' : getShortWeekday(d),
        minutes: secs > 0 ? Math.max(1, Math.round(secs / 60)) : 0,
        isToday: offset === 0,
      });
    }

    let streak = 0;
    const cursor = new Date();
    if (!secondsByDate.has(toLocalDateKey(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (secondsByDate.has(toLocalDateKey(cursor))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    return {
      sessionMinutesStudied: todayMinutes,
      currentStreakDays: streak,
      weeklyActivity: week,
    };
  }, [studySessions]);

  const { masteredCount, reviewDueCount, favoriteCount } = useMemo(() => {
    let mastered = 0;
    let due = 0;
    let favorites = 0;
    for (const w of words) {
      if (w.learningStatus === 'mastered') mastered += 1;
      else if (w.learningStatus === 'review' || w.learningStatus === 'learning') {
        due += 1;
      }
      if (w.isFavorite) favorites += 1;
    }
    return {
      masteredCount: mastered,
      reviewDueCount: due,
      favoriteCount: favorites,
    };
  }, [words]);

  // Keep iOS Home Screen Widgets synchronized whenever study data changes or app backgrounds
  useEffect(() => {
    if (!isReady) return;
    const payload = {
      words,
      wordOfTheDay,
      dueCount: reviewDueCount,
      streakDays: currentStreakDays,
      masteredCount,
      todayMinutes: sessionMinutesStudied,
      dailyGoalMinutes: settings.dailyGoal,
      appLanguage: settings.appLanguage,
    };
    const timer = setTimeout(() => {
      syncHomeScreenWidgets(payload);
    }, 350);
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'background' || nextState === 'inactive') {
        syncHomeScreenWidgets(payload, { force: true });
      }
    });
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [
    currentStreakDays,
    isReady,
    masteredCount,
    reviewDueCount,
    sessionMinutesStudied,
    settings.appLanguage,
    settings.dailyGoal,
    wordOfTheDay,
    words,
  ]);

  const value = useMemo<StudyStateContextValue>(
    () => ({
      isReady,
      dbError,
      schemaVersion,
      storageBackend,
      words,
      categories,
      reviewHistory,
      studySessions,
      settings,
      notificationPrefs,
      dailyQuote,
      savedQuoteIds,
      sessionMinutesStudied,
      currentStreakDays,
      weeklyActivity,
      recentWordIds,
      wordOfTheDay,
      masteredCount,
      reviewDueCount,
      favoriteCount,
      toggleFavoriteWord,
      setWordStatus,
      updateWordNote,
      addNewWord,
      editWord,
      removeWord,
      addCustomCategory,
      removeCategory,
      warpEntranceSeq,
      triggerWarpEntrance,
      pendingOpenBookId,
      setPendingOpenBookId,
      recordWordReview,
      toggleSaveQuote,
      recordStudySession,
      updateSettings,
      updateNotificationPrefs,
      resetLearningProgress,
      deleteAllAppData,
      restoreBackupArchive,
    }),
    [
      addCustomCategory,
      addNewWord,
      categories,
      currentStreakDays,
      dailyQuote,
      dbError,
      deleteAllAppData,
      editWord,
      favoriteCount,
      isReady,
      masteredCount,
      notificationPrefs,
      recentWordIds,
      recordStudySession,
      recordWordReview,
      removeCategory,
      removeWord,
      pendingOpenBookId,
      triggerWarpEntrance,
      warpEntranceSeq,
      resetLearningProgress,
      restoreBackupArchive,
      reviewDueCount,
      reviewHistory,
      savedQuoteIds,
      schemaVersion,
      sessionMinutesStudied,
      setWordStatus,
      settings,
      storageBackend,
      studySessions,
      toggleFavoriteWord,
      toggleSaveQuote,
      updateNotificationPrefs,
      updateSettings,
      updateWordNote,
      weeklyActivity,
      wordOfTheDay,
      words,
    ]
  );

  return (
    <StudyStateContext.Provider value={value}>
      {children}
    </StudyStateContext.Provider>
  );
}

export function useStudyState(): StudyStateContextValue {
  const context = useContext(StudyStateContext);
  if (!context) {
    throw new Error('useStudyState must be used within a StudyStateProvider');
  }
  return context;
}
