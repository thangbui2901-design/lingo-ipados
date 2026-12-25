import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

import type { EditorialWordRecord } from '@/data/editorialStarterData';
import type { AppLanguage } from '@/i18n';
import type { DailyReviewWidgetProps } from './DailyReviewWidget';
import type { WordOfTheDayWidgetProps } from './WordOfTheDayWidget';

export interface WidgetSyncPayload {
  words: EditorialWordRecord[];
  wordOfTheDay: EditorialWordRecord | null;
  dueCount: number;
  streakDays: number;
  masteredCount: number;
  todayMinutes: number;
  dailyGoalMinutes: number;
  appLanguage: AppLanguage;
}

interface LoadedWidgets {
  wordWidget: {
    updateSnapshot: (props: WordOfTheDayWidgetProps) => void;
    updateTimeline: (
      entries: { date: Date; props: WordOfTheDayWidgetProps }[]
    ) => void;
  };
  reviewWidget: {
    updateSnapshot: (props: DailyReviewWidgetProps) => void;
  };
}

let cachedWidgets: LoadedWidgets | null = null;
let lastSyncSignature = '';

function isNativeWidgetsAvailable(): boolean {
  if (Platform.OS !== 'ios') return false;
  try {
    return requireOptionalNativeModule('ExpoWidgets') !== null;
  } catch {
    return false;
  }
}

function getNativeWidgets(): LoadedWidgets | null {
  if (cachedWidgets) return cachedWidgets;
  if (!isNativeWidgetsAvailable()) return null;

  try {
    // Lazy require ensures Expo Go (without the ExpoWidgets native module) and Web never crash.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const wordMod = require('./WordOfTheDayWidget') as {
      WordOfTheDayWidget: LoadedWidgets['wordWidget'];
    };
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const reviewMod = require('./DailyReviewWidget') as {
      DailyReviewWidget: LoadedWidgets['reviewWidget'];
    };
    cachedWidgets = {
      wordWidget: wordMod.WordOfTheDayWidget,
      reviewWidget: reviewMod.DailyReviewWidget,
    };
    return cachedWidgets;
  } catch {
    return null;
  }
}

function toWordWidgetProps(
  word: EditorialWordRecord | null,
  lang: AppLanguage
): WordOfTheDayWidgetProps {
  const isVi = lang === 'vi';
  if (!word) {
    return {
      word: '',
      phonetic: '',
      partOfSpeech: '',
      meaning: '',
      definition: '',
      example: '',
      categoryName: '',
      overlineLabel: isVi ? 'TỪ CỦA NGÀY' : 'WORD OF THE DAY',
      emptyHint: isVi
        ? 'Mở Lingo để thêm từ vựng đầu tiên'
        : 'Open Lingo to add your first word',
      isSynced: true,
    };
  }
  return {
    word: word.word,
    phonetic: word.phonetic,
    partOfSpeech: word.partOfSpeech,
    meaning: word.meaning,
    definition: word.definition,
    example: word.example,
    categoryName: word.categoryName ?? '',
    overlineLabel: isVi ? 'TỪ CỦA NGÀY' : 'WORD OF THE DAY',
    emptyHint: isVi
      ? 'Mở Lingo để thêm từ vựng đầu tiên'
      : 'Open Lingo to add your first word',
    isSynced: true,
  };
}

function toReviewWidgetProps(payload: WidgetSyncPayload): DailyReviewWidgetProps {
  const isVi = payload.appLanguage === 'vi';
  return {
    dueCount: payload.dueCount,
    streakDays: payload.streakDays,
    masteredCount: payload.masteredCount,
    totalWords: payload.words.length,
    todayMinutes: payload.todayMinutes,
    dailyGoalMinutes: payload.dailyGoalMinutes,
    overlineLabel: isVi ? 'ÔN TẬP HÔM NAY' : 'DAILY REVIEW',
    dueLabel: isVi ? 'từ cần ôn' : 'Words Due',
    streakLabel: isVi ? 'Chuỗi ngày' : 'Streak',
    masteredLabel: isVi ? 'Đã thuộc' : 'Mastered',
    ctaLabel: isVi ? 'Mở thẻ ghi nhớ' : 'Start Flashcards',
    daysShort: isVi ? ' ngày' : 'd',
    minutesShort: isVi ? 'p' : 'm',
  };
}

/**
 * Safely pushes Lingo's live study data to both iOS Home Screen Widgets:
 * - WordOfTheDayWidget: schedules a 24h rotating timeline (new word every 4h)
 * - DailyReviewWidget: updates live due words, streak, mastered count & daily goal
 * No-ops safely on Expo Go, Web, and Android.
 */
export function syncHomeScreenWidgets(
  payload: WidgetSyncPayload,
  options?: { force?: boolean }
): void {
  const widgets = getNativeWidgets();
  if (!widgets) return;

  const signature = JSON.stringify({
    wotdId: payload.wordOfTheDay?.id ?? null,
    wotdText: payload.wordOfTheDay?.word ?? '',
    wotdMeaning: payload.wordOfTheDay?.meaning ?? '',
    total: payload.words.length,
    due: payload.dueCount,
    streak: payload.streakDays,
    mastered: payload.masteredCount,
    mins: payload.todayMinutes,
    goal: payload.dailyGoalMinutes,
    lang: payload.appLanguage,
  });

  if (!options?.force && signature === lastSyncSignature) return;
  lastSyncSignature = signature;

  try {
    // 1. Word of the Day Widget — rotate through up to 12 words (every 1 hour)
    if (payload.words.length === 0 || !payload.wordOfTheDay) {
      widgets.wordWidget.updateSnapshot(
        toWordWidgetProps(null, payload.appLanguage)
      );
    } else {
      const rotationPool: EditorialWordRecord[] = [
        payload.wordOfTheDay,
        ...payload.words.filter((w) => w.id !== payload.wordOfTheDay?.id),
      ].slice(0, 12);

      const now = Date.now();
      const ONE_HOUR_MS = 60 * 60 * 1000;
      const entries = rotationPool.map((item, idx) => ({
        date: new Date(now + idx * ONE_HOUR_MS),
        props: toWordWidgetProps(item, payload.appLanguage),
      }));
      widgets.wordWidget.updateTimeline(entries);
    }

    // 2. Daily Review & Streak Widget
    widgets.reviewWidget.updateSnapshot(toReviewWidgetProps(payload));
  } catch {
    // Ignore WidgetKit refresh errors so app interaction is never interrupted
  }
}
