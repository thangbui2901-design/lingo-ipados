import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { LingoIcon, type IconName } from '@/components/icons';
import { EditorialSwitch } from '@/components/motion';
import { ScreenContainer } from '@/components/navigation';
import {
  BottomSheet,
  Button,
  Card,
  CategoryChip,
  ConfirmationDialog,
  IconButton,
} from '@/components/ui';
import { useStudyState } from '@/context';
import { useAppHaptics, useResponsiveLayout } from '@/hooks';
import { useI18n, type AppLanguage } from '@/i18n';
import {
  exportFullBackupJson,
  exportVocabularyCsv,
  pickAndValidateBackupFile,
  type LingoBackupArchive,
} from '@/services/backupService';
import {
  clearTempExportCache,
  formatBytes,
  getAudioStorageStats,
} from '@/services/mediaStorage';
import { syncLocalReminders } from '@/services/notifications';
import { useTheme } from '@/theme';
import type {
  EnglishAccent,
  ProficiencyLevel,
  TextSizePreset,
  ThemeMode,
} from '@/types';

type ActiveSheet =
  | 'theme'
  | 'language'
  | 'textSize'
  | 'accent'
  | 'goals'
  | 'level'
  | 'reminders'
  | 'storage'
  | null;

const LEVELS: ProficiencyLevel[] = [
  'Beginner',
  'Elementary',
  'Intermediate',
  'Upper Intermediate',
  'Advanced',
];

const REMINDER_TIMES = ['07:30', '09:00', '19:00', '21:00'] as const;

interface SettingRowProps {
  icon: IconName;
  label: string;
  value?: string;
  loading?: boolean;
  destructive?: boolean;
  onPress: () => void;
  showDivider?: boolean;
}

const SettingRow = React.memo(function SettingRow({
  icon,
  label,
  value,
  loading = false,
  destructive = false,
  onPress,
  showDivider = true,
}: SettingRowProps) {
  const { colors, typography } = useTheme();
  const haptics = useAppHaptics();

  return (
    <View>
      <Pressable
        onPress={() => {
          if (loading) return;
          haptics.selection();
          onPress();
        }}
        accessibilityRole="button"
        accessibilityLabel={value ? `${label}, ${value}` : label}
        style={({ pressed }) => [
          styles.row,
          {
            backgroundColor: pressed ? colors.surfaceSubtle : 'transparent',
          },
        ]}
      >
        <View
          style={[
            styles.rowIconWrap,
            {
              backgroundColor: destructive
                ? colors.softError
                : colors.surfaceSubtle,
            },
          ]}
        >
          <LingoIcon
            name={icon}
            size={17}
            color={destructive ? colors.error : colors.primaryText}
          />
        </View>

        <Text
          style={[
            typography.body,
            styles.rowLabel,
            { color: destructive ? colors.error : colors.primaryText },
          ]}
          numberOfLines={1}
        >
          {label}
        </Text>

        <View style={styles.rowRight}>
          {loading ? (
            <ActivityIndicator size="small" color={colors.accent} />
          ) : (
            <>
              {value ? (
                <Text
                  style={[typography.bodySmall, { color: colors.secondaryText }]}
                  numberOfLines={1}
                >
                  {value}
                </Text>
              ) : null}
              <LingoIcon
                name="chevronRight"
                size={16}
                color={colors.tertiaryText}
              />
            </>
          )}
        </View>
      </Pressable>

      {showDivider && (
        <View
          style={[styles.insetDivider, { backgroundColor: colors.divider }]}
        />
      )}
    </View>
  );
});

function OptionCheckRow({
  title,
  subtitle,
  selected,
  onPress,
  showDivider = true,
}: {
  title: string;
  subtitle?: string;
  selected: boolean;
  onPress: () => void;
  showDivider?: boolean;
}) {
  const { colors, typography } = useTheme();
  const haptics = useAppHaptics();

  return (
    <View>
      <Pressable
        onPress={() => {
          haptics.selection();
          onPress();
        }}
        accessibilityRole="radio"
        accessibilityState={{ selected }}
        style={({ pressed }) => [
          styles.optionRow,
          { opacity: pressed ? 0.72 : 1 },
        ]}
      >
        <View style={styles.optionCopy}>
          <Text
            style={[
              typography.body,
              {
                color: selected ? colors.accentText : colors.primaryText,
                fontWeight: selected ? '600' : '400',
              },
            ]}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text style={[typography.caption, { color: colors.secondaryText }]}>
              {subtitle}
            </Text>
          ) : null}
        </View>

        {selected && (
          <LingoIcon name="check" size={18} color={colors.accent} strokeWidth={2.2} />
        )}
      </Pressable>
      {showDivider && (
        <View style={[styles.fullDivider, { backgroundColor: colors.divider }]} />
      )}
    </View>
  );
}

export default function SettingsScreen() {
  const router = useRouter();
  const {
    colors,
    typography,
    radius,
    isDark,
    mode,
    textSize,
    setThemeMode,
    setTextSize,
  } = useTheme();
  const { isTablet } = useResponsiveLayout();
  const haptics = useAppHaptics();
  const { lang, t } = useI18n();
  const {
    categories,
    words,
    reviewHistory,
    studySessions,
    savedQuoteIds,
    masteredCount,
    settings,
    notificationPrefs,
    updateSettings,
    updateNotificationPrefs,
    resetLearningProgress,
    deleteAllAppData,
    restoreBackupArchive,
  } = useStudyState();

  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [confirmDeleteAllOpen, setConfirmDeleteAllOpen] = useState(false);
  const [confirmWelcomeOpen, setConfirmWelcomeOpen] = useState(false);
  const [pendingRestore, setPendingRestore] = useState<{
    archive: LingoBackupArchive;
    fileName: string;
  } | null>(null);

  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [storageTick, setStorageTick] = useState(0);

  const storageStats = useMemo(() => {
    void storageTick;
    if (activeSheet !== 'storage') return null;
    return getAudioStorageStats();
  }, [activeSheet, storageTick]);

  const activeReminderCount = [
    notificationPrefs.dailyReminder,
    notificationPrefs.reviewReminder,
    notificationPrefs.streakReminder,
  ].filter(Boolean).length;

  const reminderSummary =
    activeReminderCount === 0
      ? t('off')
      : `${settings.reminderTime} · ${activeReminderCount} ${t('activeShort')}`;

  const themeValueLabel: Record<ThemeMode, string> = {
    light: t('themeLight'),
    dark: t('themeDark'),
    system: t('themeSystem'),
  };

  const textSizeLabel: Record<TextSizePreset, string> = {
    small: t('sizeCompact'),
    medium: t('sizeStandard'),
    large: t('sizeLarge'),
  };

  const accentLabel: Record<EnglishAccent, string> = {
    'en-US': t('accentUS'),
    'en-GB': t('accentUK'),
  };

  const handleQuickToggleTheme = () => {
    const next: ThemeMode = isDark ? 'light' : 'dark';
    haptics.lightImpact();
    setThemeMode(next, { animate: true });
    updateSettings({ themeMode: next });
  };

  const handleSelectTheme = (next: ThemeMode) => {
    setThemeMode(next, { animate: true });
    updateSettings({ themeMode: next });
    setActiveSheet(null);
  };

  const handleSelectLanguage = (nextLang: AppLanguage) => {
    updateSettings({ appLanguage: nextLang });
    setActiveSheet(null);
  };

  const handleToggleNotification = async (
    patch: Partial<typeof notificationPrefs>,
    nextTime = settings.reminderTime
  ) => {
    const merged = { ...notificationPrefs, ...patch };
    updateNotificationPrefs(patch);
    const res = await syncLocalReminders(merged, nextTime);
    setFeedback({ ok: true, message: res.message });
  };

  const handleReminderTimeChange = async (time: string) => {
    updateSettings({ reminderTime: time });
    const res = await syncLocalReminders(notificationPrefs, time);
    setFeedback({ ok: true, message: res.message });
  };

  const handleExportFullBackup = async () => {
    setBusyAction('backup');
    const res = await exportFullBackupJson({
      categories,
      words,
      reviewHistory,
      studySessions,
      settings,
      notificationPrefs,
      savedQuoteIds,
    });
    setBusyAction(null);
    setFeedback(res);
    setStorageTick((tTick) => tTick + 1);
  };

  const handleExportCsv = async () => {
    setBusyAction('csv');
    const res = await exportVocabularyCsv(words);
    setBusyAction(null);
    setFeedback(res);
    setStorageTick((tTick) => tTick + 1);
  };

  const handlePickRestoreFile = async () => {
    setBusyAction('restore');
    const res = await pickAndValidateBackupFile();
    setBusyAction(null);
    if (res.canceled) return;
    if (res.error || !res.archive) {
      setFeedback({
        ok: false,
        message: res.error ?? 'Invalid backup file.',
      });
      return;
    }
    setPendingRestore({
      archive: res.archive,
      fileName: res.fileName ?? 'backup.json',
    });
  };

  const handleConfirmRestore = async () => {
    if (!pendingRestore) return;
    setBusyAction('restore-apply');
    try {
      await restoreBackupArchive(pendingRestore.archive);
      setFeedback({
        ok: true,
        message: `${t('restoreBtn')}: ${pendingRestore.archive.words.length} ${t('words')}.`,
      });
    } catch (err: unknown) {
      setFeedback({
        ok: false,
        message:
          err instanceof Error ? err.message : 'Unable to restore backup.',
      });
    } finally {
      setBusyAction(null);
      setPendingRestore(null);
    }
  };

  const handleClearCache = () => {
    const freed = clearTempExportCache();
    setStorageTick((tTick) => tTick + 1);
    setFeedback({
      ok: true,
      message:
        freed > 0
          ? `${t('clearExportCache')}: ${formatBytes(freed)}`
          : '0 B',
    });
  };

  return (
    <ScreenContainer>
      <View style={styles.column}>
        {/* Clean Header with Animated Quick Theme Toggle */}
        <View style={styles.header}>
          <Text
            style={[
              isTablet ? typography.displayLarge : typography.h1,
              { color: colors.primaryText },
            ]}
          >
            {t('settingsTitle')}
          </Text>
          <IconButton
            icon={isDark ? 'sun' : 'moon'}
            variant="surface"
            size="sm"
            onPress={handleQuickToggleTheme}
            accessibilityLabel={t('appearance')}
          />
        </View>

        {/* Borderless Luminous Studio Banner */}
        <Card padded={false} style={styles.studioCard}>
          <View style={[styles.studioEmblem, { backgroundColor: colors.softAccent }]}>
            <LingoIcon name="bookOpen" size={20} color={colors.accentText} />
          </View>
          <View style={styles.studioCopy}>
            <Text style={[typography.h3, { color: colors.primaryText }]}>
              {t('studioTitle')}
            </Text>
            <Text style={[typography.caption, { color: colors.secondaryText }]}>
              {words.length} {t('words')} · {masteredCount} {t('masteredStatus').toLowerCase()} · {t('privateOffline')}
            </Text>
          </View>
        </Card>

        {/* Inline Feedback Toast */}
        {feedback && (
          <View
            style={[
              styles.toast,
              {
                backgroundColor: feedback.ok
                  ? colors.softSuccess
                  : colors.softError,
                borderRadius: radius.lg,
              },
            ]}
          >
            <Text
              style={[
                typography.caption,
                styles.toastText,
                { color: feedback.ok ? colors.success : colors.error },
              ]}
            >
              {feedback.message}
            </Text>
            <Pressable
              onPress={() => setFeedback(null)}
              accessibilityRole="button"
              accessibilityLabel="Dismiss"
              style={styles.toastClose}
            >
              <LingoIcon
                name="close"
                size={14}
                color={feedback.ok ? colors.success : colors.error}
              />
            </Pressable>
          </View>
        )}

        {/* Group 1: Display */}
        <Text style={[styles.sectionTitle, { color: colors.tertiaryText }]}>
          {t('sectionDisplay')}
        </Text>
        <Card padded={false} style={styles.groupCard}>
          <SettingRow
            icon={isDark ? 'moon' : 'sun'}
            label={t('appearance')}
            value={themeValueLabel[mode]}
            onPress={() => setActiveSheet('theme')}
          />
          <SettingRow
            icon="bookOpen"
            label={t('language')}
            value={lang === 'vi' ? t('langVietnamese') : t('langEnglish')}
            onPress={() => setActiveSheet('language')}
          />
          <SettingRow
            icon="sliders"
            label={t('textSize')}
            value={textSizeLabel[textSize]}
            onPress={() => setActiveSheet('textSize')}
          />
          <SettingRow
            icon="volume"
            label={t('pronunciation')}
            value={accentLabel[settings.pronunciationAccent]}
            onPress={() => setActiveSheet('accent')}
            showDivider={false}
          />
        </Card>

        {/* Group 2: Learning */}
        <Text style={[styles.sectionTitle, { color: colors.tertiaryText }]}>
          {t('sectionLearning')}
        </Text>
        <Card padded={false} style={styles.groupCard}>
          <SettingRow
            icon="clock"
            label={t('dailyGoal')}
            value={`${settings.dailyGoal}${t('minutesShort')} · ${settings.dailyWordGoal} ${t('words')}`}
            onPress={() => setActiveSheet('goals')}
          />
          <SettingRow
            icon="sparkles"
            label={t('focusLevel')}
            value={settings.learningLevel}
            onPress={() => setActiveSheet('level')}
          />
          <SettingRow
            icon="bell"
            label={t('reminders')}
            value={reminderSummary}
            onPress={() => setActiveSheet('reminders')}
            showDivider={false}
          />
        </Card>

        {/* Group 3: Data & Backup */}
        <Text style={[styles.sectionTitle, { color: colors.tertiaryText }]}>
          {t('sectionData')}
        </Text>
        <Card padded={false} style={styles.groupCard}>
          <SettingRow
            icon="download"
            label={t('backupLibrary')}
            value="JSON"
            loading={busyAction === 'backup'}
            onPress={handleExportFullBackup}
          />
          <SettingRow
            icon="bookOpen"
            label={t('exportVocabulary')}
            value="CSV"
            loading={busyAction === 'csv'}
            onPress={handleExportCsv}
          />
          <SettingRow
            icon="upload"
            label={t('restoreBackup')}
            loading={busyAction === 'restore'}
            onPress={handlePickRestoreFile}
          />
          <SettingRow
            icon="trash"
            label={t('storageAndReset')}
            onPress={() => setActiveSheet('storage')}
            showDivider={false}
          />
        </Card>

        {/* Minimal Editorial Colophon Footer */}
        <View style={styles.footer}>
          <Text style={[typography.caption, { color: colors.tertiaryText }]}>
            Lingo 1.0.0 · {t('offlineBadge')}
          </Text>
          <Pressable
            onPress={() => {
              haptics.selection();
              setConfirmWelcomeOpen(true);
            }}
            accessibilityRole="button"
            style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
          >
            <Text style={[typography.caption, { color: colors.accentText, fontWeight: '600' }]}>
              {t('previewWelcome')}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Sheet: Appearance (triggers luminous wave transition!) */}
      <BottomSheet
        visible={activeSheet === 'theme'}
        onClose={() => setActiveSheet(null)}
        title={t('appearance')}
      >
        <View style={styles.sheetList}>
          {(
            [
              { value: 'light', title: t('themeLightTitle'), subtitle: t('themeLightSub') },
              { value: 'dark', title: t('themeDarkTitle'), subtitle: t('themeDarkSub') },
              { value: 'system', title: t('themeSystemTitle'), subtitle: t('themeSystemSub') },
            ] as const
          ).map((item, idx, arr) => (
            <OptionCheckRow
              key={item.value}
              title={item.title}
              subtitle={item.subtitle}
              selected={mode === item.value}
              showDivider={idx < arr.length - 1}
              onPress={() => handleSelectTheme(item.value)}
            />
          ))}
        </View>
      </BottomSheet>

      {/* Sheet: App Language (EN <-> VI) */}
      <BottomSheet
        visible={activeSheet === 'language'}
        onClose={() => setActiveSheet(null)}
        title={t('language')}
      >
        <View style={styles.sheetList}>
          {(
            [
              { value: 'en', title: 'English', subtitle: 'Editorial English interface' },
              { value: 'vi', title: 'Tiếng Việt', subtitle: 'Giao diện tiếng Việt hoàn chỉnh' },
            ] as const
          ).map((item, idx, arr) => (
            <OptionCheckRow
              key={item.value}
              title={item.title}
              subtitle={item.subtitle}
              selected={lang === item.value}
              showDivider={idx < arr.length - 1}
              onPress={() => handleSelectLanguage(item.value)}
            />
          ))}
        </View>
      </BottomSheet>

      {/* Sheet: Text Size */}
      <BottomSheet
        visible={activeSheet === 'textSize'}
        onClose={() => setActiveSheet(null)}
        title={t('textSize')}
      >
        <View style={styles.sheetList}>
          {(
            [
              { value: 'small', title: t('sizeCompact'), subtitle: t('sizeCompactSub') },
              { value: 'medium', title: t('sizeStandard'), subtitle: t('sizeStandardSub') },
              { value: 'large', title: t('sizeLarge'), subtitle: t('sizeLargeSub') },
            ] as const
          ).map((item, idx, arr) => (
            <OptionCheckRow
              key={item.value}
              title={item.title}
              subtitle={item.subtitle}
              selected={textSize === item.value}
              showDivider={idx < arr.length - 1}
              onPress={() => {
                setTextSize(item.value);
                updateSettings({ textSize: item.value });
                setActiveSheet(null);
              }}
            />
          ))}
        </View>
      </BottomSheet>

      {/* Sheet: Pronunciation Accent */}
      <BottomSheet
        visible={activeSheet === 'accent'}
        onClose={() => setActiveSheet(null)}
        title={t('pronunciation')}
      >
        <View style={styles.sheetList}>
          {(
            [
              { value: 'en-US', title: t('accentUS') },
              { value: 'en-GB', title: t('accentUK') },
            ] as const
          ).map((item, idx, arr) => (
            <OptionCheckRow
              key={item.value}
              title={item.title}
              selected={settings.pronunciationAccent === item.value}
              showDivider={idx < arr.length - 1}
              onPress={() => {
                updateSettings({ pronunciationAccent: item.value });
                setActiveSheet(null);
              }}
            />
          ))}
        </View>
      </BottomSheet>

      {/* Sheet: Daily Goals */}
      <BottomSheet
        visible={activeSheet === 'goals'}
        onClose={() => setActiveSheet(null)}
        title={t('dailyGoal')}
      >
        <View style={styles.sheetSectionStack}>
          <View style={styles.sheetGroup}>
            <Text style={[styles.sheetLabel, { color: colors.tertiaryText }]}>
              {t('minutesPerDayUpper')}
            </Text>
            <View style={styles.chipWrap}>
              {[5, 10, 15, 20, 30].map((mins) => (
                <CategoryChip
                  key={mins}
                  label={`${mins}${t('minutesShort')}`}
                  selected={settings.dailyGoal === mins}
                  onPress={() => updateSettings({ dailyGoal: mins })}
                />
              ))}
            </View>
          </View>

          <View style={styles.sheetGroup}>
            <Text style={[styles.sheetLabel, { color: colors.tertiaryText }]}>
              {t('wordsPerDayUpper')}
            </Text>
            <View style={styles.chipWrap}>
              {[5, 10, 15, 20].map((cnt) => (
                <CategoryChip
                  key={cnt}
                  label={`${cnt} ${t('words')}`}
                  selected={settings.dailyWordGoal === cnt}
                  onPress={() => updateSettings({ dailyWordGoal: cnt })}
                />
              ))}
            </View>
          </View>
        </View>
      </BottomSheet>

      {/* Sheet: Focus Level */}
      <BottomSheet
        visible={activeSheet === 'level'}
        onClose={() => setActiveSheet(null)}
        title={t('focusLevel')}
      >
        <View style={styles.sheetList}>
          {LEVELS.map((lvl, idx) => (
            <OptionCheckRow
              key={lvl}
              title={lvl}
              selected={settings.learningLevel === lvl}
              showDivider={idx < LEVELS.length - 1}
              onPress={() => {
                updateSettings({ learningLevel: lvl });
                setActiveSheet(null);
              }}
            />
          ))}
        </View>
      </BottomSheet>

      {/* Sheet: Study Reminders */}
      <BottomSheet
        visible={activeSheet === 'reminders'}
        onClose={() => setActiveSheet(null)}
        title={t('studyRemindersTitle')}
      >
        <View style={styles.sheetSectionStack}>
          <View style={styles.switchList}>
            <View style={styles.switchRow}>
              <View style={styles.optionCopy}>
                <Text style={[typography.body, { color: colors.primaryText, fontWeight: '500' }]}>
                  {t('dailyStudy')}
                </Text>
                <Text style={[typography.caption, { color: colors.secondaryText }]}>
                  {t('promptAt')} {settings.reminderTime}
                </Text>
              </View>
              <EditorialSwitch
                value={notificationPrefs.dailyReminder}
                onValueChange={(v) => handleToggleNotification({ dailyReminder: v })}
                accessibilityLabel={t('dailyStudy')}
              />
            </View>

            <View style={[styles.fullDivider, { backgroundColor: colors.divider }]} />

            <View style={styles.switchRow}>
              <View style={styles.optionCopy}>
                <Text style={[typography.body, { color: colors.primaryText, fontWeight: '500' }]}>
                  {t('reviewDue')}
                </Text>
                <Text style={[typography.caption, { color: colors.secondaryText }]}>
                  {t('reviewDueSub')}
                </Text>
              </View>
              <EditorialSwitch
                value={notificationPrefs.reviewReminder}
                onValueChange={(v) => handleToggleNotification({ reviewReminder: v })}
                accessibilityLabel={t('reviewDue')}
              />
            </View>

            <View style={[styles.fullDivider, { backgroundColor: colors.divider }]} />

            <View style={styles.switchRow}>
              <View style={styles.optionCopy}>
                <Text style={[typography.body, { color: colors.primaryText, fontWeight: '500' }]}>
                  {t('streakCheckIn')}
                </Text>
                <Text style={[typography.caption, { color: colors.secondaryText }]}>
                  {t('streakCheckInSub')}
                </Text>
              </View>
              <EditorialSwitch
                value={notificationPrefs.streakReminder}
                onValueChange={(v) => handleToggleNotification({ streakReminder: v })}
                accessibilityLabel={t('streakCheckIn')}
              />
            </View>
          </View>

          <View style={styles.sheetGroup}>
            <Text style={[styles.sheetLabel, { color: colors.tertiaryText }]}>
              {t('preferredTime')}
            </Text>
            <View style={styles.chipWrap}>
              {REMINDER_TIMES.map((time) => (
                <CategoryChip
                  key={time}
                  label={time}
                  selected={settings.reminderTime === time}
                  onPress={() => handleReminderTimeChange(time)}
                />
              ))}
            </View>
          </View>
        </View>
      </BottomSheet>

      {/* Sheet: Storage & Reset */}
      <BottomSheet
        visible={activeSheet === 'storage'}
        onClose={() => setActiveSheet(null)}
        title={t('storageAndReset')}
      >
        <View style={styles.sheetSectionStack}>
          <View
            style={[
              styles.storageSummaryBox,
              { backgroundColor: colors.surfaceSubtle, borderRadius: radius.md },
            ]}
          >
            <Text style={[typography.bodySmall, { color: colors.primaryText }]}>
              {words.length} {t('words')} · {studySessions.length} {t('sessions')} · {reviewHistory.length} {t('reviews')}
            </Text>
            {storageStats && (
              <Text style={[typography.caption, { color: colors.secondaryText }]}>
                Audio: {storageStats.audioFileCount} ({formatBytes(storageStats.audioTotalBytes)}) · Cache: {formatBytes(storageStats.cacheTotalBytes)}
              </Text>
            )}
          </View>

          <View style={styles.sheetActions}>
            <Button
              label={t('clearExportCache')}
              variant="secondary"
              fullWidth
              onPress={handleClearCache}
            />
            <Button
              label={t('resetLearningProgress')}
              variant="secondary"
              fullWidth
              onPress={() => {
                setActiveSheet(null);
                setConfirmResetOpen(true);
              }}
            />
            <Button
              label={t('deleteAllData')}
              variant="danger"
              leftIcon="trash"
              fullWidth
              onPress={() => {
                setActiveSheet(null);
                setConfirmDeleteAllOpen(true);
              }}
            />
          </View>
        </View>
      </BottomSheet>

      {/* Confirmation Dialogs */}
      <ConfirmationDialog
        visible={pendingRestore !== null}
        title={t('restoreBackupTitle')}
        message={
          pendingRestore
            ? `${pendingRestore.archive.words.length} ${t('words')} — "${pendingRestore.fileName}"`
            : ''
        }
        confirmLabel={t('restoreBtn')}
        cancelLabel={t('cancel')}
        loading={busyAction === 'restore-apply'}
        onCancel={() => setPendingRestore(null)}
        onConfirm={handleConfirmRestore}
      />

      <ConfirmationDialog
        visible={confirmResetOpen}
        title={t('resetProgressTitle')}
        message={t('resetProgressMsg')}
        confirmLabel={t('reset')}
        cancelLabel={t('cancel')}
        destructive
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          resetLearningProgress().catch(() => undefined);
          setConfirmResetOpen(false);
        }}
      />

      <ConfirmationDialog
        visible={confirmDeleteAllOpen}
        title={t('deleteAllTitle')}
        message={t('deleteAllMsg')}
        confirmLabel={t('delete')}
        cancelLabel={t('cancel')}
        destructive
        onCancel={() => setConfirmDeleteAllOpen(false)}
        onConfirm={() => {
          deleteAllAppData()
            .then(() => {
              setConfirmDeleteAllOpen(false);
              router.replace('/welcome');
            })
            .catch(() => setConfirmDeleteAllOpen(false));
        }}
      />

      <ConfirmationDialog
        visible={confirmWelcomeOpen}
        title={t('openWelcomeTitle')}
        message={t('openWelcomeMsg')}
        confirmLabel={t('openBtn')}
        cancelLabel={t('cancel')}
        onCancel={() => setConfirmWelcomeOpen(false)}
        onConfirm={() => {
          setConfirmWelcomeOpen(false);
          router.replace('/welcome');
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  column: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  studioCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 14,
    marginBottom: 22,
  },
  studioEmblem: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  studioCopy: {
    flex: 1,
    gap: 2,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 18,
    gap: 10,
  },
  toastText: {
    flex: 1,
  },
  toastClose: {
    padding: 4,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1,
    marginLeft: 14,
    marginBottom: 8,
  },
  groupCard: {
    marginBottom: 22,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
  },
  rowIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: {
    flex: 1,
    fontWeight: '500',
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '48%',
  },
  insetDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 58,
  },
  fullDivider: {
    height: StyleSheet.hairlineWidth,
  },
  footer: {
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    marginBottom: 10,
  },
  sheetList: {
    gap: 0,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    gap: 12,
  },
  optionCopy: {
    flex: 1,
    gap: 2,
  },
  sheetSectionStack: {
    gap: 20,
  },
  sheetGroup: {
    gap: 10,
  },
  sheetLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.9,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  switchList: {
    gap: 12,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  storageSummaryBox: {
    padding: 14,
    gap: 4,
  },
  sheetActions: {
    gap: 10,
  },
});
