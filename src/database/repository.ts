import * as SQLite from 'expo-sqlite';

import type { EditorialArtworkKind } from '@/components/motion';
import {
  DEFAULT_SETTINGS,
  type EditorialWordRecord,
} from '@/data/editorialStarterData';
import { SEED_CATEGORIES, SEED_VOCABULARY_WORDS } from '@/data/seedVocabulary';
import type {
  AppSettings,
  EnglishAccent,
  LearningStatus,
  ProficiencyLevel,
  ReviewHistoryEntry,
  ReviewRating,
  SessionType,
  StudySession,
  TextSizePreset,
  ThemeMode,
  VocabularyCategory,
} from '@/types';
import {
  CURRENT_SCHEMA_VERSION,
  MIGRATION_V1_SQL,
  MIGRATION_V2_SQL,
  parseStringArray,
} from './schema';
import type {
  CreateWordInput,
  LingoDatabaseSnapshot,
  LingoRepository,
  NotificationPrefs,
  RecordReviewInput,
  RecordSessionInput,
  UpdateWordInput,
} from './types';

const DB_NAME = 'lingo.db';

interface CategoryRow {
  id: number;
  name: string;
  description: string;
  is_custom: number;
  created_at: string;
}

interface WordRow {
  id: number;
  word: string;
  phonetic: string;
  meaning: string;
  definition: string;
  part_of_speech: string;
  example: string;
  synonyms: string;
  antonyms: string;
  word_family: string;
  collocations: string;
  category_id: number | null;
  category_name: string | null;
  level: string;
  is_favorite: number;
  learning_status: string;
  notes: string;
  audio_uri: string | null;
  artwork: string;
  created_at: string;
  updated_at: string;
}

interface ReviewRow {
  id: number;
  word_id: number;
  rating: string;
  review_date: string;
  next_review_date: string;
  interval_days: number;
}

interface SessionRow {
  id: number;
  session_type: string;
  duration: number;
  words_learned: number;
  correct_answers: number;
  incorrect_answers: number;
  created_at: string;
}

interface SettingsRow {
  id: number;
  daily_goal: number;
  daily_word_goal: number;
  pronunciation_accent: string;
  theme_mode: string;
  reminder_enabled: number;
  reminder_time: string;
  text_size: string;
  has_completed_onboarding: number;
  app_language: string;
  native_language: string;
  learning_level: string;
  daily_reminder: number;
  review_reminder: number;
  streak_reminder: number;
  saved_quote_ids: string;
}

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync(DB_NAME);
  }
  return dbPromise;
}

function mapWordRow(row: WordRow): EditorialWordRecord {
  return {
    id: row.id,
    word: row.word,
    phonetic: row.phonetic,
    meaning: row.meaning,
    definition: row.definition,
    partOfSpeech: row.part_of_speech,
    example: row.example,
    synonyms: parseStringArray(row.synonyms),
    antonyms: parseStringArray(row.antonyms),
    wordFamily: parseStringArray(row.word_family),
    collocations: parseStringArray(row.collocations),
    categoryId: row.category_id,
    categoryName: row.category_name ?? 'Daily Life',
    level: row.level as ProficiencyLevel,
    isFavorite: row.is_favorite === 1,
    learningStatus: row.learning_status as LearningStatus,
    notes: row.notes,
    audioUri: row.audio_uri,
    artwork: (row.artwork || 'library') as EditorialArtworkKind,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function seedDatabaseIfNeeded(db: SQLite.SQLiteDatabase): Promise<void> {
  const seedFlag = await db.getFirstAsync<{ value: string }>(
    `SELECT value FROM schema_meta WHERE key = 'seed_v1_completed'`
  );
  if (seedFlag?.value === 'true') {
    return;
  }

  const now = new Date().toISOString();

  await db.withExclusiveTransactionAsync(async (txn) => {
    const existing = await txn.getFirstAsync<{ value: string }>(
      `SELECT value FROM schema_meta WHERE key = 'seed_v1_completed'`
    );
    if (existing?.value === 'true') return;

    await txn.runAsync(
      `INSERT OR IGNORE INTO app_settings (
        id, daily_goal, daily_word_goal, pronunciation_accent, theme_mode,
        reminder_enabled, reminder_time, text_size, has_completed_onboarding,
        app_language, native_language, learning_level, daily_reminder,
        review_reminder, streak_reminder, saved_quote_ids
      ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 0, '[]')`,
      [
        DEFAULT_SETTINGS.dailyGoal,
        DEFAULT_SETTINGS.dailyWordGoal,
        DEFAULT_SETTINGS.pronunciationAccent,
        DEFAULT_SETTINGS.themeMode,
        DEFAULT_SETTINGS.reminderEnabled ? 1 : 0,
        DEFAULT_SETTINGS.reminderTime,
        DEFAULT_SETTINGS.textSize,
        DEFAULT_SETTINGS.hasCompletedOnboarding ? 1 : 0,
        DEFAULT_SETTINGS.appLanguage,
        DEFAULT_SETTINGS.nativeLanguage,
        DEFAULT_SETTINGS.learningLevel,
      ]
    );

    for (const cat of SEED_CATEGORIES) {
      await txn.runAsync(
        `INSERT OR IGNORE INTO vocabulary_categories (id, name, description, is_custom, created_at)
         VALUES (?, ?, ?, 0, ?)`,
        [cat.id, cat.name, cat.description, now]
      );
    }

    for (const item of SEED_VOCABULARY_WORDS) {
      await txn.runAsync(
        `INSERT OR IGNORE INTO vocabulary_words (
          word, phonetic, meaning, definition, part_of_speech, example,
          synonyms, antonyms, word_family, collocations, category_id, level,
          is_favorite, learning_status, notes, artwork, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'new', '', ?, ?, ?)`,
        [
          item.word,
          item.phonetic,
          item.meaning,
          item.definition,
          item.partOfSpeech,
          item.example,
          JSON.stringify(item.synonyms),
          JSON.stringify(item.antonyms),
          JSON.stringify(item.wordFamily),
          JSON.stringify(item.collocations),
          item.categoryId,
          item.level,
          item.artwork,
          now,
          now,
        ]
      );
    }

    await txn.runAsync(
      `INSERT OR REPLACE INTO schema_meta (key, value) VALUES ('seed_v1_completed', 'true')`
    );
    await txn.runAsync(
      `INSERT OR REPLACE INTO schema_meta (key, value) VALUES ('schema_version', ?)`,
      [String(CURRENT_SCHEMA_VERSION)]
    );
  });
}

async function runMigrations(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const versionRow = await db.getFirstAsync<{ user_version: number }>(
    'PRAGMA user_version'
  );
  const currentVersion = versionRow?.user_version ?? 0;

  if (currentVersion < 1) {
    await db.execAsync(MIGRATION_V1_SQL);
  }
  if (currentVersion < 2) {
    await db.execAsync(MIGRATION_V2_SQL);
    await db.execAsync(`PRAGMA user_version = ${CURRENT_SCHEMA_VERSION}`);
  }
}

async function readSnapshot(db: SQLite.SQLiteDatabase): Promise<LingoDatabaseSnapshot> {
  const [catRows, wordRows, reviewRows, sessionRows, settingsRow] =
    await Promise.all([
      db.getAllAsync<CategoryRow>(
        `SELECT id, name, description, is_custom, created_at FROM vocabulary_categories ORDER BY is_custom ASC, id ASC`
      ),
      db.getAllAsync<WordRow>(
        `SELECT w.*, c.name AS category_name
         FROM vocabulary_words w
         LEFT JOIN vocabulary_categories c ON w.category_id = c.id
         ORDER BY w.id ASC`
      ),
      db.getAllAsync<ReviewRow>(
        `SELECT * FROM review_history ORDER BY review_date DESC LIMIT 500`
      ),
      db.getAllAsync<SessionRow>(
        `SELECT * FROM study_sessions ORDER BY created_at DESC LIMIT 500`
      ),
      db.getFirstAsync<SettingsRow>(`SELECT * FROM app_settings WHERE id = 1`),
    ]);

  const categories: VocabularyCategory[] = catRows.map((c) => ({
    id: c.id,
    name: c.name,
    description: c.description,
    isCustom: c.is_custom === 1,
    createdAt: c.created_at,
  }));

  const words: EditorialWordRecord[] = wordRows.map(mapWordRow);

  const reviewHistory: ReviewHistoryEntry[] = reviewRows.map((r) => ({
    id: r.id,
    wordId: r.word_id,
    rating: r.rating as ReviewRating,
    reviewDate: r.review_date,
    nextReviewDate: r.next_review_date,
    intervalDays: r.interval_days,
  }));

  const studySessions: StudySession[] = sessionRows.map((s) => ({
    id: s.id,
    sessionType: (s.session_type === 'vocabulary' || s.session_type === 'flashcard'
      ? s.session_type
      : 'review') as SessionType,
    duration: s.duration,
    wordsLearned: s.words_learned,
    correctAnswers: s.correct_answers,
    incorrectAnswers: s.incorrect_answers,
    createdAt: s.created_at,
  }));

  const settings: AppSettings = settingsRow
    ? {
        id: 1,
        dailyGoal: settingsRow.daily_goal,
        dailyWordGoal: settingsRow.daily_word_goal,
        pronunciationAccent: settingsRow.pronunciation_accent as EnglishAccent,
        themeMode: settingsRow.theme_mode as ThemeMode,
        reminderEnabled: settingsRow.reminder_enabled === 1,
        reminderTime: settingsRow.reminder_time,
        textSize: settingsRow.text_size as TextSizePreset,
        hasCompletedOnboarding: settingsRow.has_completed_onboarding === 1,
        appLanguage: settingsRow.app_language === 'vi' ? 'vi' : 'en',
        nativeLanguage: settingsRow.native_language === 'en' ? 'en' : 'vi',
        learningLevel: settingsRow.learning_level as ProficiencyLevel,
      }
    : DEFAULT_SETTINGS;

  const notificationPrefs: NotificationPrefs = settingsRow
    ? {
        dailyReminder: settingsRow.daily_reminder === 1,
        reviewReminder: settingsRow.review_reminder === 1,
        streakReminder: settingsRow.streak_reminder === 1,
      }
    : { dailyReminder: true, reviewReminder: true, streakReminder: false };

  const savedQuoteIds = parseStringArray(settingsRow?.saved_quote_ids);

  return {
    words,
    categories,
    reviewHistory,
    studySessions,
    settings,
    notificationPrefs,
    savedQuoteIds,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    storageBackend: 'sqlite',
  };
}

export const lingoRepository: LingoRepository = {
  async initialize() {
    const db = await getDb();
    await runMigrations(db);
    await seedDatabaseIfNeeded(db);
    return readSnapshot(db);
  },

  async createCategory(name: string, description = '') {
    const db = await getDb();
    const now = new Date().toISOString();
    const res = await db.runAsync(
      `INSERT INTO vocabulary_categories (name, description, is_custom, created_at)
       VALUES (?, ?, 1, ?)`,
      [name.trim(), description.trim(), now]
    );
    return {
      id: res.lastInsertRowId,
      name: name.trim(),
      description: description.trim(),
      isCustom: true,
      createdAt: now,
    };
  },

  async deleteCategory(categoryId: number) {
    const db = await getDb();
    const rows = await db.getAllAsync<{ id: number }>(
      `SELECT id FROM vocabulary_words WHERE category_id = ?`,
      [categoryId]
    );
    for (const row of rows) {
      await db.runAsync(`DELETE FROM review_history WHERE word_id = ?`, [row.id]);
    }
    await db.runAsync(`DELETE FROM vocabulary_words WHERE category_id = ?`, [
      categoryId,
    ]);
    await db.runAsync(`DELETE FROM vocabulary_categories WHERE id = ?`, [
      categoryId,
    ]);
  },

  async createWord(input: CreateWordInput) {
    const db = await getDb();
    const now = new Date().toISOString();
    const res = await db.runAsync(
      `INSERT INTO vocabulary_words (
        word, phonetic, meaning, definition, part_of_speech, example,
        synonyms, antonyms, word_family, collocations, category_id, level,
        is_favorite, learning_status, notes, audio_uri, artwork, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'new', ?, ?, ?, ?, ?)`,
      [
        input.word.trim(),
        input.phonetic.trim(),
        input.meaning.trim(),
        input.definition.trim(),
        input.partOfSpeech.trim(),
        input.example.trim(),
        JSON.stringify(input.synonyms ?? []),
        JSON.stringify(input.antonyms ?? []),
        JSON.stringify(input.wordFamily ?? []),
        JSON.stringify(input.collocations ?? []),
        input.categoryId,
        input.level,
        input.notes?.trim() ?? '',
        input.audioUri ?? null,
        input.artwork ?? 'library',
        now,
        now,
      ]
    );

    const row = await db.getFirstAsync<WordRow>(
      `SELECT w.*, c.name AS category_name
       FROM vocabulary_words w
       LEFT JOIN vocabulary_categories c ON w.category_id = c.id
       WHERE w.id = ?`,
      [res.lastInsertRowId]
    );
    if (!row) {
      throw new Error('Failed to load newly inserted vocabulary word.');
    }
    return mapWordRow(row);
  },

  async updateWord(wordId: number, patch: UpdateWordInput) {
    const db = await getDb();
    const current = await db.getFirstAsync<WordRow>(
      `SELECT w.*, c.name AS category_name
       FROM vocabulary_words w
       LEFT JOIN vocabulary_categories c ON w.category_id = c.id
       WHERE w.id = ?`,
      [wordId]
    );
    if (!current) return null;

    const now = new Date().toISOString();
    await db.runAsync(
      `UPDATE vocabulary_words
       SET word = ?, phonetic = ?, meaning = ?, definition = ?, part_of_speech = ?,
           example = ?, synonyms = ?, antonyms = ?, word_family = ?, collocations = ?,
           category_id = ?, level = ?, notes = ?, audio_uri = ?, updated_at = ?
       WHERE id = ?`,
      [
        patch.word !== undefined ? patch.word.trim() : current.word,
        patch.phonetic !== undefined ? patch.phonetic.trim() : current.phonetic,
        patch.meaning !== undefined ? patch.meaning.trim() : current.meaning,
        patch.definition !== undefined ? patch.definition.trim() : current.definition,
        patch.partOfSpeech !== undefined
          ? patch.partOfSpeech.trim()
          : current.part_of_speech,
        patch.example !== undefined ? patch.example.trim() : current.example,
        patch.synonyms !== undefined
          ? JSON.stringify(patch.synonyms)
          : current.synonyms,
        patch.antonyms !== undefined
          ? JSON.stringify(patch.antonyms)
          : current.antonyms,
        patch.wordFamily !== undefined
          ? JSON.stringify(patch.wordFamily)
          : current.word_family,
        patch.collocations !== undefined
          ? JSON.stringify(patch.collocations)
          : current.collocations,
        patch.categoryId !== undefined ? patch.categoryId : current.category_id,
        patch.level ?? current.level,
        patch.notes !== undefined ? patch.notes : current.notes,
        patch.audioUri !== undefined ? patch.audioUri : current.audio_uri,
        now,
        wordId,
      ]
    );

    const updated = await db.getFirstAsync<WordRow>(
      `SELECT w.*, c.name AS category_name
       FROM vocabulary_words w
       LEFT JOIN vocabulary_categories c ON w.category_id = c.id
       WHERE w.id = ?`,
      [wordId]
    );
    return updated ? mapWordRow(updated) : null;
  },

  async deleteWord(wordId: number) {
    const db = await getDb();
    await db.runAsync(`DELETE FROM vocabulary_words WHERE id = ?`, [wordId]);
  },

  async toggleFavoriteWord(wordId: number) {
    const db = await getDb();
    const row = await db.getFirstAsync<{ is_favorite: number }>(
      `SELECT is_favorite FROM vocabulary_words WHERE id = ?`,
      [wordId]
    );
    const next = row?.is_favorite === 1 ? 0 : 1;
    await db.runAsync(
      `UPDATE vocabulary_words SET is_favorite = ?, updated_at = ? WHERE id = ?`,
      [next, new Date().toISOString(), wordId]
    );
    return next === 1;
  },

  async updateWordStatus(wordId: number, status: LearningStatus) {
    const db = await getDb();
    await db.runAsync(
      `UPDATE vocabulary_words SET learning_status = ?, updated_at = ? WHERE id = ?`,
      [status, new Date().toISOString(), wordId]
    );
  },

  async updateWordNote(wordId: number, note: string) {
    const db = await getDb();
    await db.runAsync(
      `UPDATE vocabulary_words SET notes = ?, updated_at = ? WHERE id = ?`,
      [note, new Date().toISOString(), wordId]
    );
  },

  async recordReview(input: RecordReviewInput) {
    const db = await getDb();
    const now = new Date().toISOString();
    let insertedId = 0;

    await db.withExclusiveTransactionAsync(async (txn) => {
      const res = await txn.runAsync(
        `INSERT INTO review_history (word_id, rating, review_date, next_review_date, interval_days)
         VALUES (?, ?, ?, ?, ?)`,
        [
          input.wordId,
          input.rating,
          now,
          input.nextReviewDate,
          input.intervalDays,
        ]
      );
      insertedId = res.lastInsertRowId;

      await txn.runAsync(
        `UPDATE vocabulary_words SET learning_status = ?, updated_at = ? WHERE id = ?`,
        [input.nextStatus, now, input.wordId]
      );
    });

    return {
      id: insertedId,
      wordId: input.wordId,
      rating: input.rating,
      reviewDate: now,
      nextReviewDate: input.nextReviewDate,
      intervalDays: input.intervalDays,
    };
  },

  async recordStudySession(input: RecordSessionInput) {
    const db = await getDb();
    const now = new Date().toISOString();
    const res = await db.runAsync(
      `INSERT INTO study_sessions (session_type, duration, words_learned, correct_answers, incorrect_answers, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        input.sessionType,
        Math.max(0, Math.round(input.duration)),
        input.wordsLearned ?? 0,
        input.correctAnswers ?? 0,
        input.incorrectAnswers ?? 0,
        now,
      ]
    );
    return {
      id: res.lastInsertRowId,
      sessionType: input.sessionType,
      duration: Math.max(0, Math.round(input.duration)),
      wordsLearned: input.wordsLearned ?? 0,
      correctAnswers: input.correctAnswers ?? 0,
      incorrectAnswers: input.incorrectAnswers ?? 0,
      createdAt: now,
    };
  },

  async updateSettings(patch: Partial<AppSettings>) {
    const db = await getDb();
    const fields: string[] = [];
    const params: (string | number)[] = [];

    const mapping: [keyof AppSettings, string, (v: unknown) => string | number][] = [
      ['dailyGoal', 'daily_goal', (v) => Number(v)],
      ['dailyWordGoal', 'daily_word_goal', (v) => Number(v)],
      ['pronunciationAccent', 'pronunciation_accent', (v) => String(v)],
      ['themeMode', 'theme_mode', (v) => String(v)],
      ['reminderEnabled', 'reminder_enabled', (v) => (v ? 1 : 0)],
      ['reminderTime', 'reminder_time', (v) => String(v)],
      ['textSize', 'text_size', (v) => String(v)],
      ['hasCompletedOnboarding', 'has_completed_onboarding', (v) => (v ? 1 : 0)],
      ['appLanguage', 'app_language', (v) => String(v)],
      ['nativeLanguage', 'native_language', (v) => String(v)],
      ['learningLevel', 'learning_level', (v) => String(v)],
    ];

    for (const [key, col, serialize] of mapping) {
      if (patch[key] !== undefined) {
        fields.push(`${col} = ?`);
        params.push(serialize(patch[key]));
      }
    }

    if (fields.length === 0) return;
    await db.runAsync(
      `UPDATE app_settings SET ${fields.join(', ')} WHERE id = 1`,
      params
    );
  },

  async updateNotificationPrefs(patch: Partial<NotificationPrefs>) {
    const db = await getDb();
    const fields: string[] = [];
    const params: number[] = [];

    if (patch.dailyReminder !== undefined) {
      fields.push('daily_reminder = ?');
      params.push(patch.dailyReminder ? 1 : 0);
    }
    if (patch.reviewReminder !== undefined) {
      fields.push('review_reminder = ?');
      params.push(patch.reviewReminder ? 1 : 0);
    }
    if (patch.streakReminder !== undefined) {
      fields.push('streak_reminder = ?');
      params.push(patch.streakReminder ? 1 : 0);
    }
    if (fields.length === 0) return;

    await db.runAsync(
      `UPDATE app_settings SET ${fields.join(', ')} WHERE id = 1`,
      params
    );
  },

  async setSavedQuoteIds(ids: string[]) {
    const db = await getDb();
    await db.runAsync(
      `UPDATE app_settings SET saved_quote_ids = ? WHERE id = 1`,
      [JSON.stringify(ids)]
    );
  },

  async resetLearningProgress() {
    const db = await getDb();
    const now = new Date().toISOString();
    await db.withExclusiveTransactionAsync(async (txn) => {
      await txn.runAsync(
        `UPDATE vocabulary_words SET is_favorite = 0, learning_status = 'new', notes = '', updated_at = ?`,
        [now]
      );
      await txn.runAsync(`DELETE FROM review_history`);
      await txn.runAsync(`DELETE FROM study_sessions`);
      await txn.runAsync(
        `UPDATE app_settings SET saved_quote_ids = '[]' WHERE id = 1`
      );
    });
    return readSnapshot(db);
  },

  async deleteAllAppData() {
    const db = await getDb();
    await db.withExclusiveTransactionAsync(async (txn) => {
      await txn.execAsync(`
        DELETE FROM review_history;
        DELETE FROM study_sessions;
        DELETE FROM vocabulary_words;
        DELETE FROM vocabulary_categories;
        DELETE FROM app_settings;
        DELETE FROM schema_meta;
      `);
    });
    await seedDatabaseIfNeeded(db);
    return readSnapshot(db);
  },

  async restoreFromArchive(archive) {
    const db = await getDb();
    const now = new Date().toISOString();

    await db.withExclusiveTransactionAsync(async (txn) => {
      await txn.execAsync(`
        DELETE FROM review_history;
        DELETE FROM study_sessions;
        DELETE FROM vocabulary_words;
        DELETE FROM vocabulary_categories;
        DELETE FROM app_settings;
      `);

      for (const cat of archive.categories ?? []) {
        await txn.runAsync(
          `INSERT OR REPLACE INTO vocabulary_categories (id, name, description, is_custom, created_at)
           VALUES (?, ?, ?, ?, ?)`,
          [cat.id, cat.name, cat.description ?? '', cat.isCustom ? 1 : 0, cat.createdAt || now]
        );
      }

      for (const w of archive.words ?? []) {
        await txn.runAsync(
          `INSERT OR REPLACE INTO vocabulary_words (
            id, word, phonetic, meaning, definition, part_of_speech, example,
            synonyms, antonyms, word_family, collocations, category_id, level,
            is_favorite, learning_status, notes, audio_uri, artwork, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            w.id,
            w.word,
            w.phonetic ?? '',
            w.meaning ?? '',
            w.definition ?? '',
            w.partOfSpeech ?? 'noun',
            w.example ?? '',
            JSON.stringify(w.synonyms ?? []),
            JSON.stringify(w.antonyms ?? []),
            JSON.stringify(w.wordFamily ?? []),
            JSON.stringify(w.collocations ?? []),
            w.categoryId ?? null,
            w.level ?? 'Intermediate',
            w.isFavorite ? 1 : 0,
            w.learningStatus ?? 'new',
            w.notes ?? '',
            w.audioUri ?? null,
            w.artwork ?? 'library',
            w.createdAt || now,
            w.updatedAt || now,
          ]
        );
      }

      for (const r of archive.reviewHistory ?? []) {
        await txn.runAsync(
          `INSERT OR IGNORE INTO review_history (id, word_id, rating, review_date, next_review_date, interval_days)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [r.id, r.wordId, r.rating, r.reviewDate, r.nextReviewDate, r.intervalDays]
        );
      }

      for (const s of archive.studySessions ?? []) {
        await txn.runAsync(
          `INSERT OR REPLACE INTO study_sessions (id, session_type, duration, words_learned, correct_answers, incorrect_answers, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            s.id,
            s.sessionType,
            s.duration ?? 0,
            s.wordsLearned ?? 0,
            s.correctAnswers ?? 0,
            s.incorrectAnswers ?? 0,
            s.createdAt || now,
          ]
        );
      }

      const st = archive.settings ?? DEFAULT_SETTINGS;
      const np = archive.notificationPrefs ?? {
        dailyReminder: true,
        reviewReminder: true,
        streakReminder: false,
      };
      await txn.runAsync(
        `INSERT OR REPLACE INTO app_settings (
          id, daily_goal, daily_word_goal, pronunciation_accent, theme_mode,
          reminder_enabled, reminder_time, text_size, has_completed_onboarding,
          app_language, native_language, learning_level, daily_reminder,
          review_reminder, streak_reminder, saved_quote_ids
        ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          st.dailyGoal,
          st.dailyWordGoal,
          st.pronunciationAccent,
          st.themeMode,
          st.reminderEnabled ? 1 : 0,
          st.reminderTime,
          st.textSize,
          st.hasCompletedOnboarding ? 1 : 0,
          st.appLanguage,
          st.nativeLanguage,
          st.learningLevel,
          np.dailyReminder ? 1 : 0,
          np.reviewReminder ? 1 : 0,
          np.streakReminder ? 1 : 0,
          JSON.stringify(archive.savedQuoteIds ?? []),
        ]
      );

      await txn.runAsync(
        `INSERT OR REPLACE INTO schema_meta (key, value) VALUES ('seed_v1_completed', 'true')`
      );
    });

    return readSnapshot(db);
  },
};
