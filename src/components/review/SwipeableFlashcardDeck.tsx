import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { FlipFlashcard } from '@/components/motion';
import {
  Button,
  Card,
  CategoryChip,
  IconButton,
  ProgressBar,
} from '@/components/ui';
import type { EditorialWordRecord } from '@/data/editorialStarterData';
import { useAppHaptics, useResponsiveLayout } from '@/hooks';
import { useI18n, type TranslationKey } from '@/i18n';
import { speakEnglish } from '@/services/speech';
import { FONT_FAMILIES, MOTION, useTheme } from '@/theme';
import type { EnglishAccent, ReviewHistoryEntry, ReviewRating } from '@/types';

const RATING_ACTIONS: {
  rating: ReviewRating;
  labelKey: TranslationKey;
  sublabelKey?: TranslationKey;
  sublabelText?: string;
}[] = [
  { rating: 'again', labelKey: 'fcAgain', sublabelKey: 'fcSoon' },
  { rating: 'hard', labelKey: 'fcHard', sublabelText: '1d' },
  { rating: 'good', labelKey: 'fcGood', sublabelText: '3d' },
  { rating: 'easy', labelKey: 'fcEasy', sublabelText: '7d' },
];

export interface SwipeableFlashcardDeckProps {
  deck: EditorialWordRecord[];
  accent: EnglishAccent;
  reviewHistory: ReviewHistoryEntry[];
  onRateWord: (wordId: number, rating: ReviewRating) => void;
  onCompleteDeck: (stats: { reviewed: number; known: number; missedIds: number[] }) => void;
}

export function SwipeableFlashcardDeck({
  deck,
  accent,
  reviewHistory,
  onRateWord,
  onCompleteDeck,
}: SwipeableFlashcardDeckProps) {
  const { colors, typography, radius } = useTheme();
  const { isTablet, height } = useResponsiveLayout();
  const haptics = useAppHaptics();
  const { t } = useI18n();

  const isCompactPhone = !isTablet && height < 860;
  const cardHeight = isTablet
    ? 296
    : Math.max(210, Math.min(252, Math.round(height * 0.29)));

  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [knownCount, setKnownCount] = useState(0);
  const [missedIds, setMissedIds] = useState<number[]>([]);

  const translateX = useSharedValue(0);

  const activeCard = deck[index];

  const latestReview = useMemo(() => {
    if (!activeCard) return null;
    return reviewHistory.find((r) => r.wordId === activeCard.id) ?? null;
  }, [activeCard, reviewHistory]);

  const advanceWithRating = (rating: ReviewRating) => {
    if (!activeCard) return;
    onRateWord(activeCard.id, rating);

    const nextKnown =
      rating === 'good' || rating === 'easy' ? knownCount + 1 : knownCount;
    const nextMissed =
      rating === 'again' || rating === 'hard'
        ? [...missedIds, activeCard.id]
        : missedIds;

    if (rating === 'good' || rating === 'easy') {
      haptics.success();
    } else {
      haptics.warning();
    }

    setKnownCount(nextKnown);
    setMissedIds(nextMissed);
    setFlipped(false);
    translateX.set(0);

    if (index + 1 >= deck.length) {
      onCompleteDeck({
        reviewed: deck.length,
        known: nextKnown,
        missedIds: nextMissed,
      });
    } else {
      setIndex((i) => i + 1);
    }
  };

  const panGesture = Gesture.Pan()
    .activeOffsetX([-18, 18])
    .failOffsetY([-10, 10])
    .onUpdate((event) => {
      translateX.set(event.translationX);
    })
    .onEnd((event) => {
      if (event.translationX > 95) {
        translateX.set(
          withTiming(340, { duration: 200 }, (finished) => {
            if (finished) {
              runOnJS(advanceWithRating)('good');
            }
          })
        );
      } else if (event.translationX < -95) {
        translateX.set(
          withTiming(-340, { duration: 200 }, (finished) => {
            if (finished) {
              runOnJS(advanceWithRating)('again');
            }
          })
        );
      } else {
        translateX.set(withSpring(0, MOTION.springSnappy));
      }
    });

  const cardSwipeStyle = useAnimatedStyle(() => {
    const x = translateX.get();
    return {
      transform: [
        { translateX: x },
        { rotate: `${interpolate(x, [-220, 0, 220], [-8, 0, 8])}deg` },
      ],
    };
  });

  const knowBadgeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.get(), [25, 100], [0, 1]),
  }));

  const reviewBadgeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.get(), [-100, -25], [1, 0]),
  }));

  if (!activeCard) return null;

  return (
    <View style={[styles.stack, isCompactPhone && styles.stackCompact]}>
      <ProgressBar
        progress={(index + 1) / deck.length}
        height={6}
        label={`${t('fcCardLabel')} ${index + 1} ${t('fcOf')} ${deck.length}`}
        valueLabel={`${Math.round(((index + 1) / deck.length) * 100)}%`}
      />

      <GestureDetector gesture={panGesture}>
        <Animated.View style={[styles.gestureWrap, cardSwipeStyle]}>
          {/* Swipe directional hints */}
          <Animated.View
            style={[
              styles.swipeStamp,
              styles.stampLeft,
              {
                backgroundColor: colors.softSuccess,
                borderColor: colors.success,
                borderRadius: radius.pill,
                pointerEvents: 'none',
              },
              knowBadgeStyle,
            ]}
          >
            <Text style={[typography.caption, { color: colors.success }]}>
              {t('fcIKnow').toUpperCase()} ✓
            </Text>
          </Animated.View>

          <Animated.View
            style={[
              styles.swipeStamp,
              styles.stampRight,
              {
                backgroundColor: colors.softError,
                borderColor: colors.error,
                borderRadius: radius.pill,
                pointerEvents: 'none',
              },
              reviewBadgeStyle,
            ]}
          >
            <Text style={[typography.caption, { color: colors.error }]}>
              {t('fcNeedReview').toUpperCase()}
            </Text>
          </Animated.View>

          <FlipFlashcard
            flipped={flipped}
            onToggleFlip={() => setFlipped((f) => !f)}
            minHeight={cardHeight}
            front={
              <Card
                variant="subtle"
                style={[
                  styles.flashFace,
                  isCompactPhone && styles.flashFaceCompact,
                ]}
              >
                <Text style={[typography.overline, { color: colors.accent }]}>
                  {t('fcTapToFlip')}
                </Text>
                <View style={styles.flashCenter}>
                  <Text
                    style={[
                      typography.displayLarge,
                      { color: colors.primaryText, textAlign: 'center' },
                    ]}
                  >
                    {activeCard.word}
                  </Text>
                  <Text
                    style={[
                      typography.phonetic,
                      { color: colors.secondaryText, textAlign: 'center' },
                    ]}
                  >
                    {activeCard.phonetic} · {activeCard.partOfSpeech}
                  </Text>
                  <IconButton
                    icon="volume"
                    variant="subtle"
                    size="md"
                    onPress={() => speakEnglish(activeCard.word, { accent })}
                    accessibilityLabel={`Pronounce ${activeCard.word}`}
                    style={styles.speakBtn}
                  />
                </View>
                <Text style={[typography.caption, { color: colors.tertiaryText }]}>
                  {activeCard.categoryName} · {activeCard.level}
                  {latestReview ? ` · Interval ${latestReview.intervalDays}d` : ''}
                </Text>
              </Card>
            }
            back={
              <Card
                variant="accentSoft"
                style={[
                  styles.flashFace,
                  isCompactPhone && styles.flashFaceCompact,
                ]}
              >
                <Text style={[typography.overline, { color: colors.accentText }]}>
                  {t('fcMeaningContext')}
                </Text>
                <View style={styles.flashCenter}>
                  <Text
                    style={[
                      typography.h1,
                      { color: colors.primaryText, textAlign: 'center' },
                    ]}
                  >
                    {activeCard.meaning}
                  </Text>
                    <Text
                      style={[
                        typography.body,
                        styles.flashDef,
                        { color: colors.secondaryText },
                      ]}
                      numberOfLines={3}
                    >
                      {activeCard.definition}
                    </Text>
                    {activeCard.example ? (
                      <Text
                        style={[
                          typography.bodySmall,
                          styles.flashQuote,
                          { color: colors.primaryText },
                        ]}
                        numberOfLines={2}
                      >
                        “{activeCard.example}”
                      </Text>
                    ) : null}
                </View>
                <View style={styles.synWrap}>
                  {activeCard.synonyms.slice(0, 3).map((syn) => (
                    <CategoryChip key={syn} label={syn} />
                  ))}
                </View>
              </Card>
            }
          />
        </Animated.View>
      </GestureDetector>

      {/* Quick Binary Buttons (I Know / Need Review) */}
      <View style={styles.quickBinaryRow}>
        <Button
          label={t('fcNeedReview')}
          variant="secondary"
          size="sm"
          onPress={() => advanceWithRating('again')}
          style={styles.flex1}
          fullWidth
        />
        <Button
          label={t('fcIKnow')}
          variant="accent"
          size="sm"
          leftIcon="check"
          onPress={() => advanceWithRating('good')}
          style={styles.flex1}
          fullWidth
        />
      </View>

      {/* 4-Level Spaced Repetition Ratings */}
      <View style={styles.ratingRow}>
        {RATING_ACTIONS.map((act) => (
          <Card
            key={act.rating}
            variant="subtle"
            onPress={() => advanceWithRating(act.rating)}
            style={styles.ratingCard}
            accessibilityLabel={t(act.labelKey)}
          >
            <Text
              style={[
                typography.buttonSmall,
                {
                  color:
                    act.rating === 'again'
                      ? colors.error
                      : act.rating === 'easy'
                        ? colors.success
                        : colors.primaryText,
                },
              ]}
            >
              {t(act.labelKey)}
            </Text>
            <Text style={[typography.caption, { color: colors.tertiaryText }]}>
              {act.sublabelKey ? t(act.sublabelKey) : act.sublabelText}
            </Text>
          </Card>
        ))}
      </View>

      {/* Previous / Next Navigation */}
      <View style={styles.navRow}>
        <Button
          label={t('fcPrevious')}
          variant="ghost"
          size="sm"
          leftIcon="chevronLeft"
          disabled={index === 0}
          onPress={() => {
            setFlipped(false);
            setIndex((i) => Math.max(0, i - 1));
          }}
        />
        <Button
          label={flipped ? t('fcShowWord') : t('fcFlipCard')}
          variant="secondary"
          size="sm"
          onPress={() => setFlipped((f) => !f)}
        />
        <Button
          label={t('fcSkip')}
          variant="ghost"
          size="sm"
          rightIcon="chevronRight"
          disabled={index + 1 >= deck.length}
          onPress={() => {
            setFlipped(false);
            setIndex((i) => Math.min(deck.length - 1, i + 1));
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  stack: {
    gap: 14,
  },
  stackCompact: {
    gap: 10,
  },
  gestureWrap: {
    position: 'relative',
  },
  swipeStamp: {
    position: 'absolute',
    top: 14,
    zIndex: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderWidth: 1.5,
  },
  stampLeft: {
    left: 14,
  },
  stampRight: {
    right: 14,
  },
  flashFace: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 20,
  },
  flashFaceCompact: {
    paddingVertical: 14,
  },
  flashCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 8,
  },
  speakBtn: {
    marginTop: 8,
  },
  flashDef: {
    textAlign: 'center',
    marginTop: 4,
  },
  flashQuote: {
    fontFamily: FONT_FAMILIES.serif,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 8,
  },
  synWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
  },
  quickBinaryRow: {
    flexDirection: 'row',
    gap: 10,
  },
  ratingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  ratingCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 6,
    gap: 2,
  },
  navRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 2,
    paddingBottom: 4,
  },
});
