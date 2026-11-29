import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { NotificationPrefs } from '@/database';

export interface NotificationSyncResult {
  ok: boolean;
  supported: boolean;
  scheduledCount: number;
  message: string;
}

let handlerInitialized = false;

function ensureNotificationHandler(): void {
  if (handlerInitialized || Platform.OS === 'web') return;
  handlerInitialized = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

function parseReminderTime(time: string): { hour: number; minute: number } {
  const [hRaw, mRaw] = time.split(':');
  const hour = Math.max(0, Math.min(23, parseInt(hRaw ?? '9', 10) || 9));
  const minute = Math.max(0, Math.min(59, parseInt(mRaw ?? '0', 10) || 0));
  return { hour, minute };
}

export async function syncLocalReminders(
  prefs: NotificationPrefs,
  reminderTime: string
): Promise<NotificationSyncResult> {
  const anyEnabled =
    prefs.dailyReminder || prefs.reviewReminder || prefs.streakReminder;

  if (Platform.OS === 'web') {
    return {
      ok: true,
      supported: false,
      scheduledCount: 0,
      message:
        'Reminder preferences saved locally. Native OS Local Notifications schedule automatically on iPhone and iPad.',
    };
  }

  ensureNotificationHandler();

  try {
    await Notifications.cancelAllScheduledNotificationsAsync();

    if (!anyEnabled) {
      return {
        ok: true,
        supported: true,
        scheduledCount: 0,
        message: 'All local reminders are turned off.',
      };
    }

    const currentPerm = await Notifications.getPermissionsAsync();
    let granted = currentPerm.granted;
    if (!granted) {
      const requested = await Notifications.requestPermissionsAsync();
      granted = requested.granted;
    }

    if (!granted) {
      return {
        ok: false,
        supported: true,
        scheduledCount: 0,
        message:
          'Notification permission was declined. Enable Notifications for Lingo in iOS Settings to receive daily reminders.',
      };
    }

    const { hour, minute } = parseReminderTime(reminderTime);
    let scheduledCount = 0;

    if (prefs.dailyReminder) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Lingo · Daily English Vocabulary',
          body: 'Spend a few calm minutes with today’s Word of the Day and flashcards.',
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour,
          minute,
        },
      });
      scheduledCount += 1;
    }

    if (prefs.reviewReminder) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Lingo · Vocabulary Review',
          body: 'Strengthen long-term recall with a quick spaced repetition flashcard round.',
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: (hour + 4) % 24,
          minute,
        },
      });
      scheduledCount += 1;
    }

    if (prefs.streakReminder) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Lingo · Keep Your Study Rhythm',
          body: 'A quick 5-minute review before bed keeps your personal streak alive.',
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: 20,
          minute: 30,
        },
      });
      scheduledCount += 1;
    }

    return {
      ok: true,
      supported: true,
      scheduledCount,
      message: `Scheduled ${scheduledCount} local ${
        scheduledCount === 1 ? 'reminder' : 'reminders'
      } on this device.`,
    };
  } catch (err: unknown) {
    return {
      ok: false,
      supported: true,
      scheduledCount: 0,
      message:
        err instanceof Error
          ? err.message
          : 'Unable to schedule local notifications on this device.',
    };
  }
}
