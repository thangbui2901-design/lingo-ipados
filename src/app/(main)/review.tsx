import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { LingoIcon, type IconName } from '@/components/icons';
import { ScreenContainer } from '@/components/navigation';
import { MatchPairsGame } from '@/components/review/MatchPairsGame';
import { SwipeableFlashcardDeck } from '@/components/review/SwipeableFlashcardDeck';
import {
  BottomSheet,
  Button,
  Card,
  CategoryChip,
  EmptyState,
  IconButton,
  LoadingState,
  PrimaryButton,
  ProgressBar,
} from '@/components/ui';
import { useStudyState } from '@/context';
import type { EditorialWordRecord } from '@/data/editorialStarterData';
import { useAppHaptics, useResponsiveLayout } from '@/hooks';
import { useI18n, type TranslationKey } from '@/i18n';
import { speakEnglish } from '@/services/speech';
import { FONT_FAMILIES, useTheme } from '@/theme';
import type { ProficiencyLevel } from '@/types';

type ReviewModeId =
  | 'flashcard'
  | 'multiple-choice'
  | 'listen-choose'
  | 'fill-blank'
  | 'match-pairs'
  | 'difficult';

interface PracticeRowSpec {
  id: ReviewModeId;
  titleKey: TranslationKey;
  descKey: TranslationKey;
  icon: IconName;
  tintLight: string;
  tintDark: string;
}

interface SessionSummary {
  modeTitle: string;
  modeId: ReviewModeId;
  total: number;
  correct: number;
  missedWords: EditorialWordRecord[];
}

const PRACTICE_ROWS: PracticeRowSpec[] = [
  {
    id: 'multiple-choice',
    titleKey: 'modeMultipleChoice',
    descKey: 'modeMultipleChoiceDesc',
    icon: 'check',
    tintLight: '#E7EEF6',
    tintDark: '#23303D',
  },
  {
    id: 'listen-choose',
    titleKey: 'modeListenChoose',
    descKey: 'modeListenChooseDesc',
    icon: 'volume',
    tintLight: '#F6E5D4',
    tintDark: '#3B2B1F',
  },
  {
    id: 'fill-blank',
    titleKey: 'modeFillBlank',
    descKey: 'modeFillBlankDesc',
    icon: 'edit',
    tintLight: '#EBE5F5',
    tintDark: '#2E263B',
  },
  {
    id: 'match-pairs',
    titleKey: 'modeMatchPairs',
    descKey: 'modeMatchPairsDesc',
    icon: 'sparkles',
    tintLight: '#E5EFE7',
    tintDark: '#213125',
  },
  {
    id: 'difficult',
    titleKey: 'modeDifficult',
    descKey: 'modeDifficultDesc',
    icon: 'flame',
    tintLight: '#F8E4E1',
    tintDark: '#3A2320',
  },
];

const QUESTION_COUNTS = [5, 10, 15, 20] as const;
const LEVELS: ('All Levels' | ProficiencyLevel)[] = [
  'All Levels',
  'Beginner',
  'Elementary',
  'Intermediate',
  'Upper Intermediate',
  'Advanced',
];

function createBlankSentence(word: EditorialWordRecord): string {
  if (!word.example) {
    return `Use the word _____ (${word.partOfSpeech}) meaning "${word.meaning}".`;
  }
  const escaped = word.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`\\b${escaped}[a-z]*\\b`, 'gi');
  const replaced = word.example.replace(regex, '_____');
  return replaced === word.example
    ? `${word.example} (Missing word: _____)`
    : replaced;
}

export default function ReviewScreen() {
  const { colors, typography, radius, cardShadow, subtleShadow, isDark } = useTheme();
  const { isTablet } = useResponsiveLayout();
  const haptics = useAppHaptics();
  const { t } = useI18n();
  const {
    isReady,
    words,
    categories,
    reviewHistory,
    settings,
    reviewDueCount,
    recordWordReview,
    recordStudySession,
  } = useStudyState();

  const [selectedTopic, setSelectedTopic] = useState<string>('All Topics');
  const [selectedLevel, setSelectedLevel] = useState<'All Levels' | ProficiencyLevel>('All Levels');
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  const [activeMode, setActiveMode] = useState<ReviewModeId | null>(null);
  const [activeDeck, setActiveDeck] = useState<EditorialWordRecord[]>([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedChoiceId, setSelectedChoiceId] = useState<number | null>(null);
  const [blankInput, setBlankInput] = useState('');
  const [blankChecked, setBlankChecked] = useState<'correct' | 'wrong' | null>(null);
  const [showClue, setShowClue] = useState(false);
  const [quizCorrect, setQuizCorrect] = useState(0);
  const [quizMissedIds, setQuizMissedIds] = useState<number[]>([]);
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [emptyNotice, setEmptyNotice] = useState<string | null>(null);

  const difficultWords = useMemo(() => {
    const failedWordIds = new Set(
      reviewHistory
        .filter((r) => r.rating === 'again' || r.rating === 'hard')
        .map((r) => r.wordId)
    );
    return words.filter(
      (w) => w.learningStatus === 'review' || failedWordIds.has(w.id)
    );
  }, [reviewHistory, words]);

  const configuredPool = useMemo(() => {
    return words.filter((w) => {
      if (selectedTopic !== 'All Topics' && w.categoryName !== selectedTopic) {
        return false;
      }
      if (selectedLevel !== 'All Levels' && w.level !== selectedLevel) {
        return false;
      }
      return true;
    });
  }, [selectedLevel, selectedTopic, words]);

  const activeQuestion = activeDeck[quizIndex];

  const quizChoices = useMemo(() => {
    if (!activeQuestion) return [];
    const distractors = words
      .filter((w) => w.id !== activeQuestion.id)
      .slice(0, 3);
    const combined = [activeQuestion, ...distractors];
    const shift = quizIndex % Math.max(1, combined.length);
    return [...combined.slice(shift), ...combined.slice(0, shift)];
  }, [activeQuestion, quizIndex, words]);

  const startSession = (
    modeId: ReviewModeId,
    customDeck?: EditorialWordRecord[]
  ) => {
    const sourcePool =
      customDeck ??
      (modeId === 'difficult' ? difficultWords : configuredPool);

    if (sourcePool.length === 0) {
      setEmptyNotice(
        modeId === 'difficult' ? t('noDifficultWordsMsg') : t('noFilterWordsMsg')
      );
      return;
    }

    const cappedDeck = sourcePool.slice(
      0,
      modeId === 'match-pairs'
        ? Math.min(6, sourcePool.length)
        : Math.min(questionCount, sourcePool.length)
    );

    setActiveDeck(cappedDeck);
    setActiveMode(modeId);
    setQuizIndex(0);
    setSelectedChoiceId(null);
    setBlankInput('');
    setBlankChecked(null);
    setShowClue(false);
    setQuizCorrect(0);
    setQuizMissedIds([]);
    setSummary(null);

    if (modeId === 'listen-choose' && cappedDeck[0]) {
      speakEnglish(cappedDeck[0].word, { accent: settings.pronunciationAccent });
    }
  };

  const finishAndSummarize = (
    modeId: ReviewModeId,
    total: number,
    correct: number,
    missedIds: number[]
  ) => {
    const missedSet = new Set(missedIds);
    const missedWords = words.filter((w) => missedSet.has(w.id));
    const modeRow = PRACTICE_ROWS.find((m) => m.id === modeId);
    const modeTitle =
      modeId === 'flashcard'
        ? t('modeFlashcards')
        : modeRow
          ? t(modeRow.titleKey)
          : t('reviewTitle');

    recordStudySession(modeId === 'flashcard' ? 'flashcard' : 'review', Math.max(45, total * 18), {
      correctAnswers: correct,
      incorrectAnswers: Math.max(0, total - correct),
    });

    setActiveMode(null);
    setSummary({
      modeTitle,
      modeId,
      total,
      correct,
      missedWords,
    });
  };

  const handleSelectChoice = (choiceId: number) => {
    if (selectedChoiceId !== null || !activeQuestion) return;
    setSelectedChoiceId(choiceId);
    if (choiceId === activeQuestion.id) {
      haptics.success();
      setQuizCorrect((c) => c + 1);
      recordWordReview(activeQuestion.id, 'good').catch(() => undefined);
    } else {
      haptics.error();
      setQuizMissedIds((prev) => [...prev, activeQuestion.id]);
      recordWordReview(activeQuestion.id, 'again').catch(() => undefined);
    }
  };

  const handleCheckFillBlank = () => {
    if (!activeQuestion || blankChecked !== null) return;
    const normalizedInput = blankInput.trim().toLowerCase();
    const isCorrect = normalizedInput === activeQuestion.word.trim().toLowerCase();
    setBlankChecked(isCorrect ? 'correct' : 'wrong');
    if (isCorrect) {
      haptics.success();
      setQuizCorrect((c) => c + 1);
      recordWordReview(activeQuestion.id, 'good').catch(() => undefined);
    } else {
      haptics.error();
      setQuizMissedIds((prev) => [...prev, activeQuestion.id]);
      recordWordReview(activeQuestion.id, 'again').catch(() => undefined);
    }
  };

  const handleNextQuestion = () => {
    if (!activeMode) return;
    const nextIdx = quizIndex + 1;
    if (nextIdx >= activeDeck.length) {
      finishAndSummarize(activeMode, activeDeck.length, quizCorrect, quizMissedIds);
      return;
    }
    setQuizIndex(nextIdx);
    setSelectedChoiceId(null);
    setBlankInput('');
    setBlankChecked(null);
    setShowClue(false);
    if (activeMode === 'listen-choose' && activeDeck[nextIdx]) {
      speakEnglish(activeDeck[nextIdx].word, {
        accent: settings.pronunciationAccent,
      });
    }
  };

  if (!isReady) {
    return (
      <ScreenContainer>
        <LoadingState label={t('loadingLingo')} />
      </ScreenContainer>
    );
  }

  const hasCustomFilter =
    selectedTopic !== 'All Topics' ||
    selectedLevel !== 'All Levels' ||
    questionCount !== 10;

  const topicDisplay =
    selectedTopic === 'All Topics' ? t('allTopics') : selectedTopic;

  return (
    <ScreenContainer>
      <View style={styles.column}>
        {/* Clean Header + Inline Filter Trigger (no separate filter box!) */}
        <View style={styles.headerRow}>
          <View>
            <Text
              style={[
                isTablet ? typography.displayLarge : typography.h1,
                { color: colors.primaryText },
              ]}
            >
              {t('reviewTitle')}
            </Text>
            <Text style={[typography.caption, { color: colors.secondaryText, marginTop: 2 }]}>
              {configuredPool.length} {t('wordsReady')}
            </Text>
          </View>

          <Pressable
            onPress={() => {
              haptics.selection();
              setFilterSheetOpen(true);
            }}
            accessibilityRole="button"
            accessibilityLabel={t('sessionFilters')}
            style={({ pressed }) => [
              styles.filterPill,
              subtleShadow,
              {
                backgroundColor: hasCustomFilter
                  ? colors.softAccent
                  : colors.surface,
                borderRadius: radius.pill,
                opacity: pressed ? 0.78 : 1,
              },
            ]}
          >
            <LingoIcon
              name="sliders"
              size={15}
              color={hasCustomFilter ? colors.accentText : colors.secondaryText}
            />
            <Text
              style={[
                typography.caption,
                {
                  color: hasCustomFilter ? colors.accentText : colors.primaryText,
                  fontWeight: '600',
                },
              ]}
              numberOfLines={1}
            >
              {topicDisplay} · {questionCount}
            </Text>
          </Pressable>
        </View>

        {/* Surface 1: Featured Editorial Flashcards Hero Banner */}
        <Pressable
          onPress={() => {
            haptics.lightImpact();
            startSession('flashcard');
          }}
          accessibilityRole="button"
          accessibilityLabel={t('startFlashcards')}
          style={({ pressed }) => [
            styles.heroBanner,
            cardShadow,
            {
              backgroundColor: isDark ? '#2A2521' : colors.sidebar,
              borderRadius: radius.xl,
              opacity: pressed ? 0.92 : 1,
              transform: [{ scale: pressed ? 0.988 : 1 }],
            },
          ]}
        >
          <View
            style={[
              styles.heroAmbientBlob,
              { backgroundColor: colors.accent },
            ]}
          />
          <View style={styles.heroTopRow}>
            <View style={[styles.heroIconBadge, { backgroundColor: colors.accent }]}>
              <LingoIcon name="layers" size={20} color="#FFFCF7" />
            </View>
            <Text style={styles.heroMetaText}>
              {reviewDueCount > 0
                ? `${reviewDueCount} ${t('wordsDue')}`
                : `${Math.min(questionCount, configuredPool.length)} ${t('words')}`}
            </Text>
          </View>

          <Text style={styles.heroTitle}>{t('modeFlashcards')}</Text>
          <Text style={styles.heroDesc}>{t('modeFlashcardsDesc')}</Text>

          <View style={styles.heroActionRow}>
            <View style={[styles.heroCtaPill, { backgroundColor: colors.accent }]}>
              <Text style={styles.heroCtaText}>{t('startFlashcards')}</Text>
              <LingoIcon name="arrowRight" size={15} color="#FFFCF7" />
            </View>
          </View>
        </Pressable>

        {/* Surface 2: Single Cohesive Practice Modes Sheet (replaces 5 separate boxes!) */}
        <Text style={[styles.sectionLabel, { color: colors.tertiaryText }]}>
          {t('practiceModes')}
        </Text>
        <Card padded={false} style={styles.practiceListCard}>
          {PRACTICE_ROWS.map((row, idx) => (
            <View key={row.id}>
              <Pressable
                onPress={() => {
                  haptics.selection();
                  startSession(row.id);
                }}
                accessibilityRole="button"
                accessibilityLabel={t(row.titleKey)}
                style={({ pressed }) => [
                  styles.practiceRow,
                  {
                    backgroundColor: pressed
                      ? colors.surfaceSubtle
                      : 'transparent',
                  },
                ]}
              >
                <View
                  style={[
                    styles.rowIcon,
                    {
                      backgroundColor: isDark ? row.tintDark : row.tintLight,
                    },
                  ]}
                >
                  <LingoIcon
                    name={row.icon}
                    size={18}
                    color={colors.primaryText}
                  />
                </View>

                <View style={styles.rowCopy}>
                  <Text
                    style={[
                      typography.body,
                      { color: colors.primaryText, fontWeight: '600' },
                    ]}
                    numberOfLines={1}
                  >
                    {t(row.titleKey)}
                  </Text>
                  <Text
                    style={[typography.caption, { color: colors.secondaryText }]}
                    numberOfLines={1}
                  >
                    {t(row.descKey)}
                  </Text>
                </View>

                <View style={styles.rowRight}>
                  {row.id === 'difficult' && (
                    <View
                      style={[
                        styles.badgePill,
                        { backgroundColor: colors.surfaceSubtle },
                      ]}
                    >
                      <Text
                        style={[
                          typography.caption,
                          { color: colors.secondaryText, fontWeight: '600' },
                        ]}
                      >
                        {difficultWords.length}
                      </Text>
                    </View>
                  )}
                  <LingoIcon
                    name="chevronRight"
                    size={16}
                    color={colors.tertiaryText}
                  />
                </View>
              </Pressable>
              {idx < PRACTICE_ROWS.length - 1 && (
                <View
                  style={[
                    styles.insetDivider,
                    { backgroundColor: colors.divider },
                  ]}
                />
              )}
            </View>
          ))}
        </Card>
      </View>

      {/* Session Filter BottomSheet */}
      <BottomSheet
        visible={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        title={t('sessionFilters')}
        subtitle={`${configuredPool.length} ${t('wordsReady')}`}
      >
        <View style={styles.filterSheetStack}>
          <View style={styles.filterGroup}>
            <Text style={[styles.subtleLabel, { color: colors.tertiaryText }]}>
              {t('topicLabel')}
            </Text>
            <View style={styles.chipWrap}>
              <CategoryChip
                label={t('allTopics')}
                selected={selectedTopic === 'All Topics'}
                onPress={() => setSelectedTopic('All Topics')}
              />
              {categories.map((cat) => (
                <CategoryChip
                  key={cat.id}
                  label={cat.name}
                  selected={selectedTopic === cat.name}
                  onPress={() => setSelectedTopic(cat.name)}
                />
              ))}
            </View>
          </View>

          <View style={styles.filterGroup}>
            <Text style={[styles.subtleLabel, { color: colors.tertiaryText }]}>
              {t('levelLabel')}
            </Text>
            <View style={styles.chipWrap}>
              {LEVELS.map((lvl) => (
                <CategoryChip
                  key={lvl}
                  label={lvl === 'All Levels' ? t('allLevels') : lvl}
                  selected={selectedLevel === lvl}
                  onPress={() => setSelectedLevel(lvl)}
                />
              ))}
            </View>
          </View>

          <View style={styles.filterGroup}>
            <Text style={[styles.subtleLabel, { color: colors.tertiaryText }]}>
              {t('questionsPerSession')}
            </Text>
            <View style={styles.chipWrap}>
              {QUESTION_COUNTS.map((cnt) => (
                <CategoryChip
                  key={cnt}
                  label={`${cnt}`}
                  selected={questionCount === cnt}
                  onPress={() => setQuestionCount(cnt)}
                />
              ))}
            </View>
          </View>

          <View style={styles.filterSheetFooter}>
            {hasCustomFilter && (
              <Button
                label={t('reset')}
                variant="secondary"
                size="sm"
                onPress={() => {
                  setSelectedTopic('All Topics');
                  setSelectedLevel('All Levels');
                  setQuestionCount(10);
                }}
              />
            )}
            <PrimaryButton
              label={t('apply')}
              size="sm"
              onPress={() => setFilterSheetOpen(false)}
            />
          </View>
        </View>
      </BottomSheet>

      {/* Mode 1 & 6: Swipeable 3D Flashcards Sheet */}
      <BottomSheet
        visible={
          (activeMode === 'flashcard' || activeMode === 'difficult') &&
          activeDeck.length > 0
        }
        onClose={() => setActiveMode(null)}
        title={
          activeMode === 'difficult' ? t('modeDifficult') : t('modeFlashcards')
        }
        subtitle={t('flashcardHint')}
        maxWidth={620}
      >
        <SwipeableFlashcardDeck
          deck={activeDeck}
          accent={settings.pronunciationAccent}
          reviewHistory={reviewHistory}
          onRateWord={(wordId, rating) => {
            recordWordReview(wordId, rating).catch(() => undefined);
          }}
          onCompleteDeck={(stats) =>
            finishAndSummarize(
              activeMode ?? 'flashcard',
              stats.reviewed,
              stats.known,
              stats.missedIds
            )
          }
        />
      </BottomSheet>

      {/* Mode 2 & 3: Multiple Choice & Listen-and-Choose Sheet */}
      <BottomSheet
        visible={
          (activeMode === 'multiple-choice' || activeMode === 'listen-choose') &&
          activeQuestion !== undefined
        }
        onClose={() => setActiveMode(null)}
        title={
          activeMode === 'listen-choose'
            ? t('modeListenChoose')
            : t('modeMultipleChoice')
        }
        subtitle={`${quizIndex + 1} / ${activeDeck.length} · ${quizCorrect}`}
        maxWidth={600}
      >
        {activeQuestion && (
          <View style={styles.sessionStack}>
            <ProgressBar
              progress={(quizIndex + 1) / activeDeck.length}
              height={5}
            />

            <Card variant="subtle" style={styles.promptCard}>
              {activeMode === 'listen-choose' ? (
                <View style={styles.centerPrompt}>
                  <IconButton
                    icon="volume"
                    variant="ink"
                    size="lg"
                    onPress={() =>
                      speakEnglish(activeQuestion.word, {
                        accent: settings.pronunciationAccent,
                      })
                    }
                    accessibilityLabel={t('listen')}
                  />
                  <Text style={[typography.bodySmall, { color: colors.secondaryText }]}>
                    {t('listenPrompt')}
                  </Text>
                </View>
              ) : (
                <View style={styles.centerPrompt}>
                  <Text style={[typography.displayLarge, { color: colors.primaryText }]}>
                    {activeQuestion.word}
                  </Text>
                  <Text style={[typography.phonetic, { color: colors.secondaryText }]}>
                    {activeQuestion.phonetic} · {activeQuestion.partOfSpeech}
                  </Text>
                </View>
              )}
            </Card>

            <View style={styles.choicesList}>
              {quizChoices.map((choice) => {
                const isCorrect = choice.id === activeQuestion.id;
                const isSelected = selectedChoiceId === choice.id;
                let bgColor = colors.surface;
                if (selectedChoiceId !== null) {
                  if (isCorrect) {
                    bgColor = colors.softSuccess;
                  } else if (isSelected) {
                    bgColor = colors.softError;
                  }
                }

                return (
                  <Card
                    key={choice.id}
                    onPress={() => handleSelectChoice(choice.id)}
                    style={{ backgroundColor: bgColor }}
                  >
                    <Text style={[typography.h3, { color: colors.primaryText }]}>
                      {activeMode === 'listen-choose'
                        ? choice.word
                        : choice.meaning}
                    </Text>
                    {selectedChoiceId !== null && isCorrect && (
                      <Text
                        style={[
                          typography.caption,
                          styles.feedbackText,
                          { color: colors.success },
                        ]}
                      >
                        {choice.word} ({choice.phonetic}) — {choice.definition}
                      </Text>
                    )}
                  </Card>
                );
              })}
            </View>

            {selectedChoiceId !== null && (
              <PrimaryButton
                label={
                  quizIndex + 1 >= activeDeck.length
                    ? t('viewResults')
                    : t('next')
                }
                rightIcon="arrowRight"
                fullWidth
                onPress={handleNextQuestion}
              />
            )}
          </View>
        )}
      </BottomSheet>

      {/* Mode 4: Fill in the Blank Sheet */}
      <BottomSheet
        visible={activeMode === 'fill-blank' && activeQuestion !== undefined}
        onClose={() => setActiveMode(null)}
        title={t('modeFillBlank')}
        subtitle={`${quizIndex + 1} / ${activeDeck.length} · ${quizCorrect}`}
        maxWidth={600}
      >
        {activeQuestion && (
          <View style={styles.sessionStack}>
            <ProgressBar
              progress={(quizIndex + 1) / activeDeck.length}
              height={5}
            />

            <Card variant="subtle" style={styles.promptCard}>
              <Text
                style={[
                  typography.h2,
                  styles.blankSentence,
                  { color: colors.primaryText },
                ]}
              >
                “{createBlankSentence(activeQuestion)}”
              </Text>
              <Text style={[typography.bodySmall, { color: colors.secondaryText }]}>
                {activeQuestion.meaning} ({activeQuestion.partOfSpeech})
              </Text>
              {showClue && (
                <Text style={[typography.caption, { color: colors.accentText }]}>
                  {t('hint')}: “{activeQuestion.word.slice(0, 2)}...” ({activeQuestion.word.length})
                </Text>
              )}
            </Card>

            <TextInput
              value={blankInput}
              onChangeText={setBlankInput}
              editable={blankChecked === null}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder={t('typeMissingWord')}
              placeholderTextColor={colors.tertiaryText}
              onSubmitEditing={handleCheckFillBlank}
              style={[
                styles.blankInput,
                typography.bodyLarge,
                {
                  color: colors.primaryText,
                  backgroundColor: colors.surfaceSubtle,
                  borderRadius: radius.md,
                },
              ]}
            />

            {blankChecked !== null && (
              <Card
                style={{
                  backgroundColor:
                    blankChecked === 'correct'
                      ? colors.softSuccess
                      : colors.softError,
                }}
              >
                <Text
                  style={[
                    typography.h3,
                    {
                      color:
                        blankChecked === 'correct'
                          ? colors.success
                          : colors.error,
                    },
                  ]}
                >
                  {blankChecked === 'correct'
                    ? t('exactMatch')
                    : `${t('answerLabel')}: ${activeQuestion.word} ${activeQuestion.phonetic}`}
                </Text>
                <Text style={[typography.bodySmall, { color: colors.primaryText }]}>
                  {activeQuestion.definition}
                </Text>
              </Card>
            )}

            {blankChecked === null ? (
              <View style={styles.blankBtns}>
                <Button
                  label={t('hint')}
                  variant="secondary"
                  size="sm"
                  onPress={() => setShowClue(true)}
                />
                <Button
                  label={t('listen')}
                  variant="secondary"
                  size="sm"
                  leftIcon="volume"
                  onPress={() =>
                    speakEnglish(activeQuestion.word, {
                      accent: settings.pronunciationAccent,
                    })
                  }
                />
                <PrimaryButton
                  label={t('check')}
                  size="sm"
                  onPress={handleCheckFillBlank}
                />
              </View>
            ) : (
              <PrimaryButton
                label={
                  quizIndex + 1 >= activeDeck.length
                    ? t('viewResults')
                    : t('next')
                }
                rightIcon="arrowRight"
                fullWidth
                onPress={handleNextQuestion}
              />
            )}
          </View>
        )}
      </BottomSheet>

      {/* Mode 5: Match Pairs Sheet */}
      <BottomSheet
        visible={activeMode === 'match-pairs' && activeDeck.length > 0}
        onClose={() => setActiveMode(null)}
        title={t('modeMatchPairs')}
        subtitle={t('modeMatchPairsDesc')}
        maxWidth={640}
      >
        <MatchPairsGame
          words={activeDeck}
          onComplete={(res) => {
            res.missedIds.forEach((id) => {
              recordWordReview(id, 'again').catch(() => undefined);
            });
            finishAndSummarize('match-pairs', res.total, res.correct, res.missedIds);
          }}
        />
      </BottomSheet>

      {/* Post-Session Summary */}
      <BottomSheet
        visible={summary !== null}
        onClose={() => setSummary(null)}
        title={t('sessionComplete')}
        subtitle={summary?.modeTitle}
        maxWidth={600}
      >
        {summary && (
          <View style={styles.sessionStack}>
            <Card variant="accentSoft" style={styles.summaryHero}>
              <Text style={[typography.metricLarge, { color: colors.primaryText }]}>
                {summary.correct} / {summary.total}
              </Text>
              <Text style={[typography.subtitle, { color: colors.accentText }]}>
                {Math.round(
                  summary.total > 0 ? (summary.correct / summary.total) * 100 : 100
                )}
                % {t('accuracy')}
              </Text>
            </Card>

            {summary.missedWords.length > 0 ? (
              <View style={styles.missedSection}>
                <Text style={[styles.subtleLabel, { color: colors.error }]}>
                  {t('toRevisit')} ({summary.missedWords.length})
                </Text>
                {summary.missedWords.map((w) => (
                  <Card key={w.id} variant="subtle" style={styles.missedItem}>
                    <View style={styles.missedTop}>
                      <Text style={[typography.h3, { color: colors.primaryText }]}>
                        {w.word}
                      </Text>
                      <Text style={[typography.phonetic, { color: colors.secondaryText }]}>
                        {w.phonetic}
                      </Text>
                    </View>
                    <Text style={[typography.bodySmall, { color: colors.primaryText }]}>
                      {w.meaning}
                    </Text>
                  </Card>
                ))}

                <PrimaryButton
                  label={`${t('retryMissed')} (${summary.missedWords.length})`}
                  rightIcon="arrowRight"
                  fullWidth
                  onPress={() => {
                    const retryDeck = summary.missedWords;
                    const mode = summary.modeId;
                    setSummary(null);
                    startSession(mode, retryDeck);
                  }}
                />
              </View>
            ) : (
              <Card variant="subtle">
                <Text style={[typography.body, { color: colors.success }]}>
                  {t('perfectRound')}
                </Text>
              </Card>
            )}

            <Button
              label={t('done')}
              variant="secondary"
              fullWidth
              onPress={() => setSummary(null)}
            />
          </View>
        )}
      </BottomSheet>

      {/* Honest Empty Notice Sheet */}
      <BottomSheet
        visible={emptyNotice !== null}
        onClose={() => setEmptyNotice(null)}
        title={t('noWordsAvailable')}
      >
        <EmptyState
          icon="review"
          title={t('adjustFilters')}
          description={emptyNotice ?? ''}
          actionLabel={t('resetFilters')}
          onActionPress={() => {
            setSelectedTopic('All Topics');
            setSelectedLevel('All Levels');
            setEmptyNotice(null);
          }}
        />
      </BottomSheet>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  column: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 18,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 13,
    paddingVertical: 8,
    maxWidth: '52%',
  },
  heroBanner: {
    padding: 22,
    marginBottom: 24,
    overflow: 'hidden',
    position: 'relative',
  },
  heroAmbientBlob: {
    position: 'absolute',
    top: -60,
    right: -45,
    width: 190,
    height: 190,
    borderRadius: 95,
    opacity: 0.16,
    pointerEvents: 'none',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  heroIconBadge: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroMetaText: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255, 250, 242, 0.72)',
  },
  heroTitle: {
    fontFamily: FONT_FAMILIES.serif,
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '700',
    color: '#FFFCF7',
  },
  heroDesc: {
    fontSize: 14,
    lineHeight: 20,
    color: 'rgba(255, 250, 242, 0.78)',
    marginTop: 4,
    marginBottom: 18,
  },
  heroActionRow: {
    flexDirection: 'row',
  },
  heroCtaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
  },
  heroCtaText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFCF7',
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1,
    marginLeft: 14,
    marginBottom: 8,
  },
  practiceListCard: {
    marginBottom: 16,
  },
  practiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 15,
    gap: 14,
  },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badgePill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  insetDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 70,
  },
  subtleLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.9,
  },
  filterSheetStack: {
    gap: 18,
  },
  filterGroup: {
    gap: 8,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterSheetFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 4,
  },
  sessionStack: {
    gap: 14,
  },
  promptCard: {
    paddingVertical: 20,
    gap: 8,
  },
  centerPrompt: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  choicesList: {
    gap: 10,
  },
  feedbackText: {
    marginTop: 4,
  },
  blankSentence: {
    fontFamily: FONT_FAMILIES.serif,
    fontStyle: 'italic',
    fontWeight: '400',
  },
  blankInput: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  blankBtns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  summaryHero: {
    alignItems: 'center',
    paddingVertical: 20,
    gap: 4,
  },
  missedSection: {
    gap: 10,
  },
  missedItem: {
    padding: 12,
    gap: 4,
  },
  missedTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
