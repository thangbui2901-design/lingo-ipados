export const CURRENT_SCHEMA_VERSION = 2;

/**
 * Migration v1/v2: Vocabulary-focused local SQLite schema with safe versioned
 * upgrades and guaranteed one-time idempotent seeding.
 */
export const MIGRATION_V1_SQL = `
CREATE TABLE IF NOT EXISTS schema_meta (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS vocabulary_categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  is_custom INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS vocabulary_words (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  word TEXT NOT NULL UNIQUE COLLATE NOCASE,
  phonetic TEXT NOT NULL DEFAULT '',
  meaning TEXT NOT NULL,
  definition TEXT NOT NULL DEFAULT '',
  part_of_speech TEXT NOT NULL DEFAULT '',
  example TEXT NOT NULL DEFAULT '',
  synonyms TEXT NOT NULL DEFAULT '[]',
  antonyms TEXT NOT NULL DEFAULT '[]',
  word_family TEXT NOT NULL DEFAULT '[]',
  collocations TEXT NOT NULL DEFAULT '[]',
  category_id INTEGER,
  level TEXT NOT NULL DEFAULT 'Intermediate',
  is_favorite INTEGER NOT NULL DEFAULT 0,
  learning_status TEXT NOT NULL DEFAULT 'new',
  notes TEXT NOT NULL DEFAULT '',
  audio_uri TEXT,
  artwork TEXT NOT NULL DEFAULT 'library',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (category_id) REFERENCES vocabulary_categories(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS review_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  word_id INTEGER NOT NULL,
  rating TEXT NOT NULL,
  review_date TEXT NOT NULL,
  next_review_date TEXT NOT NULL,
  interval_days INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (word_id) REFERENCES vocabulary_words(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS study_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_type TEXT NOT NULL,
  duration INTEGER NOT NULL DEFAULT 0,
  words_learned INTEGER NOT NULL DEFAULT 0,
  correct_answers INTEGER NOT NULL DEFAULT 0,
  incorrect_answers INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS app_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  daily_goal INTEGER NOT NULL DEFAULT 15,
  daily_word_goal INTEGER NOT NULL DEFAULT 10,
  pronunciation_accent TEXT NOT NULL DEFAULT 'en-US',
  theme_mode TEXT NOT NULL DEFAULT 'light',
  reminder_enabled INTEGER NOT NULL DEFAULT 1,
  reminder_time TEXT NOT NULL DEFAULT '09:00',
  text_size TEXT NOT NULL DEFAULT 'medium',
  has_completed_onboarding INTEGER NOT NULL DEFAULT 0,
  app_language TEXT NOT NULL DEFAULT 'en',
  native_language TEXT NOT NULL DEFAULT 'vi',
  learning_level TEXT NOT NULL DEFAULT 'Intermediate',
  daily_reminder INTEGER NOT NULL DEFAULT 1,
  review_reminder INTEGER NOT NULL DEFAULT 1,
  streak_reminder INTEGER NOT NULL DEFAULT 0,
  saved_quote_ids TEXT NOT NULL DEFAULT '[]'
);

CREATE INDEX IF NOT EXISTS idx_vocab_status ON vocabulary_words(learning_status);
CREATE INDEX IF NOT EXISTS idx_vocab_category ON vocabulary_words(category_id);
CREATE INDEX IF NOT EXISTS idx_vocab_favorite ON vocabulary_words(is_favorite);
CREATE INDEX IF NOT EXISTS idx_review_word ON review_history(word_id, next_review_date);
CREATE INDEX IF NOT EXISTS idx_sessions_date ON study_sessions(created_at);
`;

/**
 * Migration v2: Cleanly removes deprecated listening tables for users
 * upgrading from v1 while preserving all vocabulary words, reviews, and settings.
 */
export const MIGRATION_V2_SQL = `
DROP TABLE IF EXISTS listening_notes;
DROP TABLE IF EXISTS listening_segments;
DROP TABLE IF EXISTS listening_lessons;
DELETE FROM study_sessions WHERE session_type = 'listening';
`;

export function parseStringArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}
