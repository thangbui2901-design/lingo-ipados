import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';

import { LingoIcon, type IconName } from '@/components/icons';
import {
  AnimatedHeartButton,
  AudioWaveformBars,
  EditorialArtwork,
} from '@/components/motion';
import {
  ScreenContainer,
  useDictionary,
  useSpotlightSearch,
} from '@/components/navigation';
import {
  BottomSheet,
  Button,
  Card,
  CategoryChip,
  IconButton,
  LoadingState,
  PrimaryButton,
  ProgressBar,
  ProgressRing,
  SectionHeader,
} from '@/components/ui';
import { useStudyState } from '@/context';
import { useAppHaptics, useResponsiveLayout } from '@/hooks';
import { useI18n, type TranslationKey } from '@/i18n';
import { speakEnglish, stopSpeech } from '@/services/speech';
import { FONT_FAMILIES, useTheme } from '@/theme';
import type { MainRouteHref } from '@/types';

function getGreetingKey(): TranslationKey {
  const hour = new Date().getHours();
  if (hour < 12) return 'greetingMorning';
  if (hour < 18) return 'greetingAfternoon';
  return 'greetingEvening';
}

function getFormattedToday(lang: 'en' | 'vi'): string {
  try {
    return new Intl.DateTimeFormat(lang === 'vi' ? 'vi-VN' : 'en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }).format(new Date());
  } catch {
    return lang === 'vi' ? 'Hôm nay' : 'Today';
  }
}

interface QuickAccessItem {
  labelKey: TranslationKey;
  icon: IconName;
  href: MainRouteHref;
  tintLight: string;
  tintDark: string;
}

const QUICK_ACCESS_ITEMS: QuickAccessItem[] = [
  {
    labelKey: 'navVocabulary',
    icon: 'vocabulary',
    href: '/(main)/vocabulary',
    tintLight: '#E7EEF6',
    tintDark: '#23303D',
  },
  {
    labelKey: 'flashcards',
    icon: 'layers',
    href: '/(main)/review',
    tintLight: '#F6E5D4',
    tintDark: '#3B2B1F',
  },
  {
    labelKey: 'quizzes',
    icon: 'sparkles',
    href: '/(main)/review',
    tintLight: '#EBE5F5',
    tintDark: '#2E263B',
  },
  {
    labelKey: 'navProgress',
    icon: 'progress',
    href: '/(main)/progress',
    tintLight: '#E5EFE7',
    tintDark: '#213125',
  },
];

/**
 * Playful cartoon spring pop-up triggered when arriving via Welcome Warp Zoom.
 * Completely passive (0ms overhead) during regular tab switches.
 */
function WarpPopSection({
  warpSeq,
  order,
  style,
  children,
}: {
  warpSeq: number;
  order: number;
  style?: object;
  children: React.ReactNode;
}) {
  const pop = useSharedValue(warpSeq > 0 ? 0 : 1);

  useEffect(() => {
    if (warpSeq === 0) return;
    pop.set(0);
    pop.set(
      withDelay(
        order * 65,
        withSpring(1, {
          damping: 11,
          stiffness: 220,
          mass: 0.78,
        })
      )
    );
  }, [order, pop, warpSeq]);

  const animStyle = useAnimatedStyle(() => {
    const p = pop.get();
    return {
      opacity: interpolate(p, [0, 0.35, 1], [0, 0.9, 1]),
      transform: [
        { translateY: interpolate(p, [0, 1], [48, 0]) },
        { scale: interpolate(p, [0, 1], [0.88, 1]) },
      ],
    };
  });

  return <Animated.View style={[animStyle, style]}>{children}</Animated.View>;
}

function HighlightedExample({
  sentence,
  targetWord,
  accentColor,
  textColor,
}: {
  sentence: string;
  targetWord: string;
  accentColor: string;
  textColor: string;
}) {
  const { typography } = useTheme();
  const escaped = targetWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = sentence.split(new RegExp(`(${escaped})`, 'gi'));

  return (
    <Text
      style={[
        typography.bodySmall,
        styles.exampleQuote,
        { color: textColor },
      ]}
      numberOfLines={2}
    >
      “
      {parts.map((part, idx) =>
        part.toLowerCase() === targetWord.toLowerCase() ? (
          <Text
            key={idx}
            style={{ color: accentColor, fontWeight: '700', fontStyle: 'italic' }}
          >
            {part}
          </Text>
        ) : (
          <Text key={idx}>{part}</Text>
        )
      )}
      ”
    </Text>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const { colors, typography, radius, subtleShadow, isDark } = useTheme();
  const { isTablet, canSplitDetail } = useResponsiveLayout();
  const haptics = useAppHaptics();
  const { lang, t } = useI18n();
  const { openSpotlight } = useSpotlightSearch();
  const { openDictionary } = useDictionary();
  const {
    isReady,
    words,
    settings,
    dailyQuote,
    savedQuoteIds,
    sessionMinutesStudied,
    currentStreakDays,
    recentWordIds,
    wordOfTheDay,
    masteredCount,
    reviewDueCount,
    warpEntranceSeq,
    toggleFavoriteWord,
    setWordStatus,
    toggleSaveQuote,
    updateSettings,
  } = useStudyState();

  const [speakingTarget, setSpeakingTarget] = useState<'word' | 'quote' | null>(null);
  const [goalSheetOpen, setGoalSheetOpen] = useState(false);
  const [customGoalText, setCustomGoalText] = useState(String(settings.dailyGoal));
  const [wotdSheetOpen, setWotdSheetOpen] = useState(false);

  const greetingKey = useMemo(() => getGreetingKey(), []);
  const todayLabel = useMemo(() => getFormattedToday(lang), [lang]);

  const recentWords = useMemo(
    () =>
      recentWordIds
        .map((id) => words.find((w) => w.id === id))
        .filter((w): w is NonNullable<typeof w> => Boolean(w))
        .slice(0, 5),
    [recentWordIds, words]
  );

  const dailyGoalProgress =
    settings.dailyGoal > 0
      ? Math.min(1, sessionMinutesStudied / settings.dailyGoal)
      : 0;
  const dailyGoalPercent = Math.round(dailyGoalProgress * 100);
  const masteryRatio = words.length > 0 ? masteredCount / words.length : 0;
  const quoteSaved = savedQuoteIds.includes(dailyQuote.id);

  if (!isReady) {
    return (
      <ScreenContainer>
        <LoadingState label={t('loadingLingo')} />
      </ScreenContainer>
    );
  }

  const handleSpeakWord = (accent = settings.pronunciationAccent) => {
    if (!wordOfTheDay) return;
    if (speakingTarget === 'word') {
      stopSpeech();
      setSpeakingTarget(null);
      return;
    }
    setSpeakingTarget('word');
    speakEnglish(wordOfTheDay.word, {
      accent,
      rate: 0.92,
      onDone: () => setSpeakingTarget((curr) => (curr === 'word' ? null : curr)),
    });
  };

  const handleSpeakQuote = () => {
    if (speakingTarget === 'quote') {
      stopSpeech();
      setSpeakingTarget(null);
      return;
    }
    setSpeakingTarget('quote');
    speakEnglish(dailyQuote.text, {
      accent: settings.pronunciationAccent,
      rate: 0.95,
      onDone: () => setSpeakingTarget((curr) => (curr === 'quote' ? null : curr)),
    });
  };

  const applyCustomGoal = () => {
    const parsed = parseInt(customGoalText, 10);
    if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= 180) {
      updateSettings({ dailyGoal: parsed });
      setGoalSheetOpen(false);
    }
  };

  return (
    <ScreenContainer>
      {/* Header with macOS Spotlight Search Button */}
      <WarpPopSection warpSeq={warpEntranceSeq} order={0}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={[typography.caption, { color: colors.tertiaryText }]}>
              {todayLabel}
            </Text>
            <Text
              style={[
                isTablet ? typography.displayLarge : typography.h1,
                styles.greeting,
                { color: colors.primaryText },
              ]}
            >
              {t(greetingKey)}
            </Text>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              onPress={() => {
                haptics.selection();
                router.navigate('/(main)/progress');
              }}
              style={[
                styles.streakBadge,
                subtleShadow,
                {
                  backgroundColor: colors.surface,
                  borderRadius: radius.pill,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel={`${t('streak')} ${currentStreakDays}`}
            >
              <LingoIcon
                name="flame"
                size={15}
                color={currentStreakDays > 0 ? colors.accent : colors.secondaryText}
              />
              <Text style={[typography.caption, { color: colors.primaryText, fontWeight: '600' }]}>
                {currentStreakDays}{t('daysShort')}
              </Text>
            </Pressable>

            <IconButton
              icon="bookOpen"
              variant="surface"
              size="sm"
              iconColor={colors.accentText}
              onPress={() => openDictionary()}
              accessibilityLabel={t('dictionary')}
            />

            <IconButton
              icon="search"
              variant="surface"
              size="sm"
              onPress={openSpotlight}
              accessibilityLabel={t('search')}
            />
          </View>
        </View>
      </WarpPopSection>

      {/* TOP OPEN EDITORIAL DAILY INSPIRATION (OUTSIDE ANY BOX!) */}
      <WarpPopSection warpSeq={warpEntranceSeq} order={1}>
        <View style={styles.openQuoteSection}>
          <View style={[styles.quoteAccentBar, { backgroundColor: colors.accent }]} />
          <View style={styles.openQuoteBody}>
            <View style={styles.openQuoteTop}>
              <Text style={[styles.subtleLabel, { color: colors.tertiaryText }]}>
                {t('dailyQuote')}
              </Text>
              <View style={styles.quoteActionBtns}>
                {speakingTarget === 'quote' && (
                  <AudioWaveformBars active barCount={4} maxHeight={13} />
                )}
                <IconButton
                  icon={speakingTarget === 'quote' ? 'pause' : 'volume'}
                  size="sm"
                  variant="ghost"
                  onPress={handleSpeakQuote}
                  accessibilityLabel={t('listen')}
                />
                <IconButton
                  icon={quoteSaved ? 'bookmarkFilled' : 'bookmark'}
                  size="sm"
                  variant="ghost"
                  iconColor={quoteSaved ? colors.accent : colors.secondaryText}
                  onPress={() => toggleSaveQuote(dailyQuote.id)}
                  accessibilityLabel={t('saved')}
                />
              </View>
            </View>

            <Text
              style={[
                isTablet ? typography.h2 : typography.h3,
                styles.quoteSerifText,
                { color: colors.primaryText },
              ]}
            >
              “{dailyQuote.text}”
            </Text>

            <Text
              style={[typography.bodySmall, { color: colors.secondaryText }]}
            >
              {dailyQuote.translation}
            </Text>
          </View>
        </View>
      </WarpPopSection>

      {/* Row 1: Word of the Day + Daily Review */}
      <View
        style={[
          styles.bentoRow,
          isTablet ? styles.rowHorizontal : styles.rowStacked,
        ]}
      >
        <WarpPopSection
          warpSeq={warpEntranceSeq}
          order={2}
          style={isTablet ? styles.flexHero : undefined}
        >
          {wordOfTheDay ? (
            <Card padded={false} style={styles.fillCard}>
              <View
                style={[
                  styles.wotdInner,
                  canSplitDetail ? styles.wotdRow : styles.wotdCol,
                ]}
              >
                {!canSplitDetail && (
                  <EditorialArtwork
                    kind={wordOfTheDay.artwork}
                    height={132}
                    borderRadius={0}
                  />
                )}

                <View style={canSplitDetail ? styles.wotdCopyDesktop : styles.wotdCopyMobile}>
                  <View style={styles.wotdTopBar}>
                    <Text style={[styles.subtleLabel, { color: colors.tertiaryText }]}>
                      {t('wordOfTheDay')}
                    </Text>
                    <AnimatedHeartButton
                      active={wordOfTheDay.isFavorite}
                      size={19}
                      onPress={() => toggleFavoriteWord(wordOfTheDay.id)}
                      accessibilityLabel={t('favorites')}
                    />
                  </View>

                  <Text
                    style={[
                      isTablet ? typography.displayLarge : typography.wordTitle,
                      { color: colors.primaryText },
                    ]}
                  >
                    {wordOfTheDay.word}
                  </Text>

                  <View style={styles.phoneticRow}>
                    <Text
                      style={[
                        typography.phonetic,
                        { color: colors.secondaryText },
                      ]}
                    >
                      {wordOfTheDay.phonetic} · {wordOfTheDay.partOfSpeech}
                    </Text>
                    <IconButton
                      icon="volume"
                      size="sm"
                      variant="subtle"
                      onPress={() => handleSpeakWord()}
                      accessibilityLabel={`Pronounce ${wordOfTheDay.word}`}
                    />
                    {speakingTarget === 'word' && (
                      <AudioWaveformBars active barCount={4} maxHeight={14} />
                    )}
                  </View>

                  <Text
                    style={[
                      typography.bodyLarge,
                      styles.wotdMeaning,
                      { color: colors.primaryText },
                    ]}
                    numberOfLines={1}
                  >
                    {wordOfTheDay.meaning}
                  </Text>

                  <HighlightedExample
                    sentence={wordOfTheDay.example}
                    targetWord={wordOfTheDay.word}
                    accentColor={colors.accent}
                    textColor={colors.secondaryText}
                  />

                  <View style={styles.wotdActions}>
                    <PrimaryButton
                      label={t('learnMore')}
                      size="sm"
                      rightIcon="arrowRight"
                      onPress={() => setWotdSheetOpen(true)}
                    />
                  </View>
                </View>

                {canSplitDetail && (
                  <View style={styles.wotdArtDesktop}>
                    <EditorialArtwork
                      kind={wordOfTheDay.artwork}
                      height={224}
                      borderRadius={radius.md}
                    />
                  </View>
                )}
              </View>
            </Card>
          ) : (
            <Card style={styles.emptyWotdCard}>
              <Text style={[styles.subtleLabel, { color: colors.tertiaryText }]}>
                {t('wordOfTheDay')}
              </Text>
              <Text style={[typography.h2, { color: colors.primaryText }]}>
                {t('emptyBookTitle')}
              </Text>
              <Text style={[typography.bodySmall, { color: colors.secondaryText }]}>
                {t('emptyBookDesc')}
              </Text>
              <View style={styles.wotdActions}>
                <PrimaryButton
                  label={t('newBook')}
                  size="sm"
                  leftIcon="plus"
                  onPress={() => router.navigate('/(main)/vocabulary')}
                />
              </View>
            </Card>
          )}
        </WarpPopSection>

        <WarpPopSection
          warpSeq={warpEntranceSeq}
          order={3}
          style={isTablet ? styles.flexSide : undefined}
        >
          <Card
            onPress={() => router.navigate('/(main)/review')}
            style={styles.reviewCard}
            accessibilityLabel={t('navReview')}
          >
            <View style={styles.cardTopMeta}>
              <Text style={[styles.subtleLabel, { color: colors.tertiaryText }]}>
                {t('dailyReview')}
              </Text>
              <Text style={[typography.caption, { color: colors.tertiaryText }]}>
                {words.length} {t('words')}
              </Text>
            </View>

            <EditorialArtwork
              kind="library"
              height={96}
              borderRadius={radius.md}
              style={styles.reviewArt}
            />

            <View style={styles.reviewTitleRow}>
              <View style={styles.flex1}>
                <Text
                  style={[typography.h2, { color: colors.primaryText }]}
                  numberOfLines={1}
                >
                  {reviewDueCount > 0
                    ? `${reviewDueCount} ${t('wordsDue')}`
                    : t('startFlashcards')}
                </Text>
                <Text
                  style={[typography.caption, { color: colors.secondaryText, marginTop: 2 }]}
                  numberOfLines={1}
                >
                  {t('flashcardsSubtitle')}
                </Text>
              </View>
              <View
                style={[
                  styles.arrowCircle,
                  { backgroundColor: colors.inkButton },
                ]}
              >
                <LingoIcon
                  name="arrowRight"
                  size={17}
                  color={colors.inkButtonText}
                />
              </View>
            </View>

            <ProgressBar
              progress={masteryRatio}
              height={5}
              color={colors.success}
              label={t('masteredStatus')}
              valueLabel={`${masteredCount} / ${words.length}`}
            />
          </Card>
        </WarpPopSection>
      </View>

      {/* Row 2: Daily Goal + Quick Access */}
      <View
        style={[
          styles.bentoRow,
          isTablet ? styles.rowHorizontal : styles.rowStacked,
        ]}
      >
        <WarpPopSection
          warpSeq={warpEntranceSeq}
          order={4}
          style={isTablet ? styles.flexSide : undefined}
        >
          <Card style={styles.compactCard}>
            <SectionHeader
              title={t('dailyGoal')}
              actionLabel={t('edit')}
              onActionPress={() => {
                setCustomGoalText(String(settings.dailyGoal));
                setGoalSheetOpen(true);
              }}
            />
            <View style={styles.goalContent}>
              <ProgressRing
                progress={dailyGoalProgress}
                size={88}
                strokeWidth={8}
                centerLabel={`${dailyGoalPercent}%`}
                centerSublabel={`${sessionMinutesStudied}/${settings.dailyGoal}${t('minutesShort')}`}
              />
              <View style={styles.goalDetails}>
                <Text style={[typography.h3, { color: colors.primaryText }]}>
                  {settings.dailyGoal} {t('minPerDay')}
                </Text>
                <Text
                  style={[
                    typography.caption,
                    styles.goalMeta,
                    { color: colors.secondaryText },
                  ]}
                >
                  {settings.dailyWordGoal} {t('wordsPerDayTarget')}
                </Text>
              </View>
            </View>
          </Card>
        </WarpPopSection>

        <WarpPopSection
          warpSeq={warpEntranceSeq}
          order={5}
          style={isTablet ? styles.flexHero : undefined}
        >
          <Card style={styles.compactCard}>
            <SectionHeader title={t('quickAccess')} style={styles.quickHeader} />
            <View style={styles.quickRow}>
              {QUICK_ACCESS_ITEMS.map((item) => (
                <Pressable
                  key={item.labelKey}
                  onPress={() => {
                    haptics.selection();
                    router.navigate(item.href);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={t(item.labelKey)}
                  style={({ pressed }) => [
                    styles.quickItem,
                    { opacity: pressed ? 0.68 : 1 },
                  ]}
                >
                  <View
                    style={[
                      styles.quickMedallion,
                      {
                        backgroundColor: isDark
                          ? item.tintDark
                          : item.tintLight,
                      },
                    ]}
                  >
                    <LingoIcon
                      name={item.icon}
                      size={21}
                      color={colors.primaryText}
                    />
                  </View>
                  <Text
                    style={[
                      typography.caption,
                      styles.quickLabel,
                      { color: colors.primaryText },
                    ]}
                    numberOfLines={1}
                  >
                    {t(item.labelKey)}
                  </Text>
                </Pressable>
              ))}
            </View>
          </Card>
        </WarpPopSection>
      </View>

      {/* Recent Words (shown cleanly only once user has touched words) */}
      {recentWords.length > 0 && (
        <WarpPopSection warpSeq={warpEntranceSeq} order={6}>
          <Card style={styles.recentCard}>
            <SectionHeader
              title={t('recent')}
              actionLabel={t('all')}
              onActionPress={() => router.navigate('/(main)/vocabulary')}
              style={styles.quickHeader}
            />
            <View style={styles.recentChips}>
              {recentWords.map((w) => (
                <CategoryChip
                  key={w.id}
                  label={w.word}
                  selected={w.learningStatus === 'mastered'}
                  onPress={() => router.navigate('/(main)/vocabulary')}
                />
              ))}
            </View>
          </Card>
        </WarpPopSection>
      )}

      {/* Word of the Day Full Sheet */}
      {wordOfTheDay && (
        <BottomSheet
          visible={wotdSheetOpen}
          onClose={() => setWotdSheetOpen(false)}
          title={wordOfTheDay.word}
          subtitle={`${wordOfTheDay.phonetic} · ${wordOfTheDay.partOfSpeech} · ${wordOfTheDay.level}`}
        >
          <View style={styles.sheetStack}>
            <EditorialArtwork
              kind={wordOfTheDay.artwork}
              height={148}
              borderRadius={radius.lg}
            />
            <View style={styles.sheetPronounceRow}>
              <Button
                label="US"
                variant="secondary"
                size="sm"
                leftIcon="volume"
                onPress={() => handleSpeakWord('en-US')}
              />
              <Button
                label="UK"
                variant="secondary"
                size="sm"
                leftIcon="volume"
                onPress={() => handleSpeakWord('en-GB')}
              />
            </View>

            <View style={styles.sheetSection}>
              <Text style={[styles.subtleLabel, { color: colors.tertiaryText }]}>
                {t('meaning')}
              </Text>
              <Text style={[typography.h3, { color: colors.primaryText }]}>
                {wordOfTheDay.meaning}
              </Text>
              <Text style={[typography.body, { color: colors.secondaryText }]}>
                {wordOfTheDay.definition}
              </Text>
            </View>

            <View style={styles.sheetSection}>
              <Text style={[styles.subtleLabel, { color: colors.tertiaryText }]}>
                {t('example')}
              </Text>
              <HighlightedExample
                sentence={wordOfTheDay.example}
                targetWord={wordOfTheDay.word}
                accentColor={colors.accent}
                textColor={colors.primaryText}
              />
            </View>

            {wordOfTheDay.synonyms.length > 0 && (
              <View style={styles.sheetSection}>
                <Text style={[styles.subtleLabel, { color: colors.tertiaryText }]}>
                  {t('synonyms')}
                </Text>
                <View style={styles.recentChips}>
                  {wordOfTheDay.synonyms.map((syn) => (
                    <CategoryChip key={syn} label={syn} />
                  ))}
                </View>
              </View>
            )}

            <View style={styles.sheetFooterActions}>
              <PrimaryButton
                label={
                  wordOfTheDay.learningStatus === 'mastered'
                    ? t('masteredStatus')
                    : t('markMastered')
                }
                leftIcon="check"
                onPress={() => {
                  setWordStatus(wordOfTheDay.id, 'mastered');
                  setWotdSheetOpen(false);
                }}
              />
              <Button
                label={t('navVocabulary')}
                variant="secondary"
                onPress={() => {
                  setWotdSheetOpen(false);
                  router.navigate('/(main)/vocabulary');
                }}
              />
            </View>
          </View>
        </BottomSheet>
      )}

      {/* Daily Learning Goal Sheet */}
      <BottomSheet
        visible={goalSheetOpen}
        onClose={() => setGoalSheetOpen(false)}
        title={t('dailyGoal')}
        subtitle={t('minutesPerDay')}
      >
        <View style={styles.sheetStack}>
          <View style={styles.recentChips}>
            {[5, 10, 15, 20, 30].map((mins) => (
              <CategoryChip
                key={mins}
                label={`${mins}${t('minutesShort')}`}
                selected={settings.dailyGoal === mins}
                onPress={() => {
                  updateSettings({ dailyGoal: mins });
                  setCustomGoalText(String(mins));
                  setGoalSheetOpen(false);
                }}
              />
            ))}
          </View>

          <View style={styles.customGoalRow}>
            <TextInput
              value={customGoalText}
              onChangeText={setCustomGoalText}
              keyboardType="number-pad"
              placeholder={t('customMinutes')}
              placeholderTextColor={colors.tertiaryText}
              style={[
                styles.customInput,
                typography.body,
                {
                  color: colors.primaryText,
                  backgroundColor: colors.surfaceSubtle,
                  borderRadius: radius.md,
                },
              ]}
            />
            <PrimaryButton label={t('save')} size="md" onPress={applyCustomGoal} />
          </View>
        </View>
      </BottomSheet>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  flexHero: { flex: 1.4 },
  flexSide: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 14,
  },
  headerText: {
    flex: 1,
  },
  greeting: {
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    gap: 5,
  },
  openQuoteSection: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 14,
    paddingVertical: 6,
    paddingHorizontal: 2,
    marginBottom: 20,
  },
  quoteAccentBar: {
    width: 3,
    borderRadius: 2,
    marginVertical: 4,
  },
  openQuoteBody: {
    flex: 1,
    gap: 4,
  },
  openQuoteTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  quoteActionBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  quoteSerifText: {
    fontFamily: FONT_FAMILIES.serif,
    fontStyle: 'italic',
    fontWeight: '400',
  },
  subtleLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.9,
  },
  bentoRow: {
    gap: 14,
    marginBottom: 14,
  },
  rowHorizontal: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  rowStacked: {
    flexDirection: 'column',
  },
  fillCard: {
    flex: 1,
  },
  emptyWotdCard: {
    flex: 1,
    gap: 10,
    justifyContent: 'center',
  },
  wotdInner: {
    flex: 1,
  },
  wotdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    gap: 18,
  },
  wotdCol: {
    flexDirection: 'column',
  },
  wotdCopyDesktop: {
    flex: 1.2,
  },
  wotdCopyMobile: {
    padding: 18,
    paddingTop: 14,
  },
  wotdArtDesktop: {
    flex: 0.88,
  },
  wotdTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  phoneticRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
    marginBottom: 10,
  },
  wotdMeaning: {
    fontWeight: '600',
    marginBottom: 6,
  },
  exampleQuote: {
    fontFamily: FONT_FAMILIES.serif,
    fontStyle: 'italic',
    marginBottom: 14,
  },
  wotdActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reviewCard: {
    flex: 1,
    gap: 12,
  },
  cardTopMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reviewArt: {
    marginVertical: 2,
  },
  reviewTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  arrowCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactCard: {
    flex: 1,
  },
  recentCard: {
    marginBottom: 6,
  },
  goalContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginTop: 14,
  },
  goalDetails: {
    flex: 1,
    gap: 3,
  },
  goalMeta: {
    marginTop: 1,
  },
  quickHeader: {
    marginBottom: 16,
  },
  quickRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  quickItem: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
  },
  quickMedallion: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    fontWeight: '600',
    textAlign: 'center',
  },
  recentChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sheetStack: {
    gap: 16,
  },
  sheetSection: {
    gap: 5,
  },
  sheetPronounceRow: {
    flexDirection: 'row',
    gap: 8,
  },
  sheetFooterActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 4,
  },
  customGoalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  customInput: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
});
