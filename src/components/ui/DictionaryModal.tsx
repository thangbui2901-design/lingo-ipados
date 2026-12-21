import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LingoIcon } from '@/components/icons';
import { AudioWaveformBars } from '@/components/motion';
import { useStudyState } from '@/context';
import { useAppHaptics, useResponsiveLayout } from '@/hooks';
import { useI18n } from '@/i18n';
import {
  clearDictionaryHistory,
  fetchWordAutocompleteSuggestions,
  getRecentDictionaryHistory,
  lookupDictionaryWord,
  normalizePartOfSpeechForSave,
  type DictionaryEntry,
} from '@/services/dictionaryService';
import { speakEnglish, stopSpeech } from '@/services/speech';
import { FONT_FAMILIES, HIT_SLOP, useTheme } from '@/theme';
import type { EnglishAccent } from '@/types';
import { Button } from './Button';
import { CategoryChip } from './CategoryChip';
import { IconButton } from './IconButton';

export interface DictionaryModalProps {
  visible: boolean;
  initialQuery?: string;
  onClose: () => void;
}

const SAMPLE_WORDS = ['serendipity', 'resilient', 'eloquent', 'ubiquitous'];

interface AutocompleteSuggestion {
  word: string;
  meaning?: string;
  source: 'library' | 'history' | 'online';
}

function HighlightedPrefixText({
  word,
  prefix,
  baseColor,
  accentColor,
}: {
  word: string;
  prefix: string;
  baseColor: string;
  accentColor: string;
}) {
  const lowerWord = word.toLowerCase();
  const lowerPrefix = prefix.trim().toLowerCase();
  if (!lowerPrefix || !lowerWord.startsWith(lowerPrefix)) {
    return (
      <Text style={[styles.suggestWordText, { color: baseColor }]}>{word}</Text>
    );
  }
  const matched = word.slice(0, lowerPrefix.length);
  const rest = word.slice(lowerPrefix.length);
  return (
    <Text style={[styles.suggestWordText, { color: baseColor }]}>
      <Text style={{ color: accentColor, fontWeight: '700' }}>{matched}</Text>
      {rest}
    </Text>
  );
}

function DictionaryBody({ initialQuery }: { initialQuery?: string }) {
  const { colors, typography, radius, subtleShadow, isDark } = useTheme();
  const haptics = useAppHaptics();
  const { t } = useI18n();
  const { words, categories, addNewWord } = useStudyState();

  const [query, setQuery] = useState(initialQuery ?? '');
  const [isTypingQuery, setIsTypingQuery] = useState(false);
  const [onlineSuggestions, setOnlineSuggestions] = useState<{
    prefix: string;
    items: string[];
  }>({ prefix: '', items: [] });
  const [loading, setLoading] = useState(Boolean(initialQuery?.trim()));
  const [entry, setEntry] = useState<DictionaryEntry | null>(null);
  const [errorKind, setErrorKind] = useState<'not_found' | 'offline' | null>(null);
  const [suggestedEnglish, setSuggestedEnglish] = useState<string | null>(null);
  const [history, setHistory] = useState<DictionaryEntry[]>([]);
  const [speakingAccent, setSpeakingAccent] = useState<EnglishAccent | null>(null);
  const [selectedBookName, setSelectedBookName] = useState<string>(
    categories[0]?.name ?? 'Daily Life'
  );
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const wordsRef = useRef(words);
  useEffect(() => {
    wordsRef.current = words;
  }, [words]);

  const cardReveal = useSharedValue(0);

  const animateResultIn = useCallback(() => {
    cardReveal.set(0);
    cardReveal.set(withSpring(1, { damping: 20, stiffness: 260, mass: 0.78 }));
  }, [cardReveal]);

  const resultAnimStyle = useAnimatedStyle(() => {
    const p = cardReveal.get();
    return {
      opacity: p,
      transform: [
        { translateY: interpolate(p, [0, 1], [12, 0]) },
        { scale: interpolate(p, [0, 1], [0.97, 1]) },
      ],
    };
  });

  const refreshHistory = useCallback(async () => {
    const list = await getRecentDictionaryHistory();
    setHistory(list);
  }, []);

  const runLookup = useCallback(
    async (rawTerm: string, options?: { forceOnline?: boolean }) => {
      const cleaned = rawTerm.trim();
      if (!cleaned) return;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setQuery(cleaned);
      setIsTypingQuery(false);
      setLoading(true);
      setErrorKind(null);
      setSuggestedEnglish(null);
      setSavedBanner(null);

      const res = await lookupDictionaryWord(cleaned, wordsRef.current, {
        forceOnline: options?.forceOnline,
        signal: controller.signal,
      });

      if (controller.signal.aborted) return;

      setLoading(false);
      if (res.ok && res.entry) {
        setEntry(res.entry);
        animateResultIn();
        refreshHistory().catch(() => undefined);
      } else {
        setEntry(null);
        setErrorKind(res.errorKind === 'offline' ? 'offline' : 'not_found');
        setSuggestedEnglish(res.suggestedEnglish ?? null);
      }
    },
    [animateResultIn, refreshHistory]
  );

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    abortRef.current = controller;

    getRecentDictionaryHistory()
      .then((list) => {
        if (active) setHistory(list);
      })
      .catch(() => undefined);

    const startTerm = initialQuery?.trim();
    if (startTerm) {
      lookupDictionaryWord(startTerm, wordsRef.current, {
        signal: controller.signal,
      })
        .then(async (res) => {
          if (!active || controller.signal.aborted) return;
          setLoading(false);
          if (res.ok && res.entry) {
            setEntry(res.entry);
            animateResultIn();
            const list = await getRecentDictionaryHistory();
            if (active) setHistory(list);
          } else {
            setEntry(null);
            setErrorKind(res.errorKind === 'offline' ? 'offline' : 'not_found');
            setSuggestedEnglish(res.suggestedEnglish ?? null);
          }
        })
        .catch(() => {
          if (active) setLoading(false);
        });
    }

    return () => {
      active = false;
      controller.abort();
      stopSpeech();
    };
  }, [animateResultIn, initialQuery]);

  // Fetch live online prefix autocomplete suggestions (debounced 180ms)
  useEffect(() => {
    const trimmed = query.trim().toLowerCase();
    if (!isTypingQuery || !trimmed) return;

    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetchWordAutocompleteSuggestions(trimmed, controller.signal)
        .then((items) => {
          if (!controller.signal.aborted) {
            setOnlineSuggestions({ prefix: trimmed, items });
          }
        })
        .catch(() => undefined);
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [isTypingQuery, query]);

  // Combine offline library + cached history + live online prefix suggestions
  const autocompleteSuggestions = useMemo<AutocompleteSuggestion[]>(() => {
    const q = query.trim().toLowerCase();
    if (!isTypingQuery || !q) return [];

    const seen = new Set<string>();
    const results: AutocompleteSuggestion[] = [];
    const pushUnique = (item: AutocompleteSuggestion) => {
      const key = item.word.trim().toLowerCase();
      if (!key || seen.has(key)) return;
      seen.add(key);
      results.push(item);
    };

    // 1. User's library words starting with prefix
    for (const w of words) {
      if (w.word.toLowerCase().startsWith(q)) {
        pushUnique({ word: w.word, meaning: w.meaning, source: 'library' });
        if (results.length >= 4) break;
      }
    }

    // 2. Cached recent history words starting with prefix
    for (const h of history) {
      if (h.word.toLowerCase().startsWith(q)) {
        pushUnique({
          word: h.word,
          meaning: h.vietnameseMeaning || undefined,
          source: 'history',
        });
        if (results.length >= 6) break;
      }
    }

    // 3. Live online English autocomplete suggestions (e.g. "be" -> "bee", "benefit", ...)
    if (
      onlineSuggestions.prefix &&
      (onlineSuggestions.prefix === q || q.startsWith(onlineSuggestions.prefix))
    ) {
      for (const word of onlineSuggestions.items) {
        if (word.toLowerCase().startsWith(q)) {
          pushUnique({ word, source: 'online' });
          if (results.length >= 8) break;
        }
      }
    }

    // 4. Fallback: library words matching anywhere in word or Vietnamese meaning
    if (results.length < 6) {
      for (const w of words) {
        if (
          w.word.toLowerCase().includes(q) ||
          w.meaning.toLowerCase().includes(q)
        ) {
          pushUnique({ word: w.word, meaning: w.meaning, source: 'library' });
          if (results.length >= 8) break;
        }
      }
    }

    return results.slice(0, 7);
  }, [history, isTypingQuery, onlineSuggestions, query, words]);

  const existingLibraryWord = useMemo(() => {
    if (!entry) return null;
    const key = entry.word.trim().toLowerCase();
    return words.find((w) => w.word.trim().toLowerCase() === key) ?? null;
  }, [entry, words]);

  const handleSpeak = (accent: EnglishAccent) => {
    if (!entry) return;
    if (speakingAccent === accent) {
      stopSpeech();
      setSpeakingAccent(null);
      return;
    }
    haptics.selection();
    setSpeakingAccent(accent);
    speakEnglish(entry.word, {
      accent,
      rate: 0.92,
      onDone: () => setSpeakingAccent((curr) => (curr === accent ? null : curr)),
    });
  };

  const handleSaveToBook = async () => {
    if (!entry || saving || existingLibraryWord) return;
    setSaving(true);
    const primaryMeaning = entry.meanings[0];
    const primaryDef = primaryMeaning?.definitions[0];
    const targetBook = selectedBookName || categories[0]?.name || 'Daily Life';

    const res = await addNewWord({
      word: entry.word,
      phonetic: entry.phonetic,
      partOfSpeech: normalizePartOfSpeechForSave(
        primaryMeaning?.partOfSpeech ?? 'noun'
      ),
      meaning:
        entry.vietnameseMeaning || primaryDef?.definition || entry.word,
      definition: primaryDef?.definition || entry.vietnameseMeaning || '',
      example: primaryDef?.example || '',
      synonyms: entry.synonyms.slice(0, 6),
      antonyms: entry.antonyms.slice(0, 6),
      categoryName: targetBook,
      level: 'Intermediate',
    });

    setSaving(false);
    if (res.ok) {
      haptics.success();
      setSavedBanner(`${t('dictionarySavedToast')} ${targetBook}`);
    }
  };

  const handleClearHistory = async () => {
    haptics.selection();
    await clearDictionaryHistory();
    setHistory([]);
  };

  const sourceBadgeLabel =
    entry?.source === 'library'
      ? t('dictionarySourceLibrary')
      : entry?.source === 'cache'
        ? t('dictionarySourceCache')
        : t('dictionarySourceOnline');

  return (
    <View style={styles.root}>
      {/* Search Bar + Look Up Button */}
      <View style={styles.searchRow}>
        <View
          style={[
            styles.inputShell,
            subtleShadow,
            {
              backgroundColor: colors.surfaceSubtle,
              borderRadius: radius.lg,
            },
          ]}
        >
          <LingoIcon name="search" size={18} color={colors.accent} />
          <TextInput
            value={query}
            onChangeText={(txt) => {
              setQuery(txt);
              setIsTypingQuery(txt.trim().length > 0);
            }}
            onSubmitEditing={() => runLookup(query)}
            placeholder={t('dictionaryPlaceholder')}
            placeholderTextColor={colors.tertiaryText}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            autoFocus={!initialQuery}
            style={[
              styles.searchInput,
              typography.body,
              { color: colors.primaryText },
            ]}
          />
          {query.length > 0 && (
            <Pressable
              onPress={() => {
                setQuery('');
                setIsTypingQuery(false);
                setOnlineSuggestions({ prefix: '', items: [] });
                setEntry(null);
                setErrorKind(null);
                setSuggestedEnglish(null);
              }}
              hitSlop={HIT_SLOP}
              accessibilityRole="button"
              accessibilityLabel="Clear"
              style={styles.clearBtn}
            >
              <LingoIcon name="close" size={15} color={colors.secondaryText} />
            </Pressable>
          )}
        </View>

        <Button
          label={t('lookupBtn')}
          variant="accent"
          size="sm"
          disabled={!query.trim() || loading}
          onPress={() => runLookup(query)}
          style={styles.lookupBtn}
        />
      </View>

      {/* Live Prefix Autocomplete Dropdown (e.g. "be" -> bee, benefit, believe...) */}
      {autocompleteSuggestions.length > 0 && (
        <View
          style={[
            styles.autocompleteBox,
            {
              backgroundColor: colors.surfaceSubtle,
              borderRadius: radius.lg,
            },
          ]}
        >
          {autocompleteSuggestions.map((item, idx) => (
            <View key={`${item.word}-${idx}`}>
              <Pressable
                onPress={() => {
                  haptics.selection();
                  runLookup(item.word);
                }}
                accessibilityRole="button"
                accessibilityLabel={item.word}
                style={({ pressed }) => [
                  styles.autocompleteRow,
                  {
                    backgroundColor: pressed ? colors.softAccent : 'transparent',
                  },
                ]}
              >
                <LingoIcon
                  name={item.source === 'library' ? 'bookOpen' : 'search'}
                  size={15}
                  color={
                    item.source === 'library'
                      ? colors.accent
                      : colors.tertiaryText
                  }
                />
                <View style={styles.autocompleteCopy}>
                  <HighlightedPrefixText
                    word={item.word}
                    prefix={query}
                    baseColor={colors.primaryText}
                    accentColor={colors.accent}
                  />
                  {item.meaning ? (
                    <Text
                      style={[
                        typography.caption,
                        { color: colors.secondaryText },
                      ]}
                      numberOfLines={1}
                    >
                      {item.meaning}
                    </Text>
                  ) : null}
                </View>
                <LingoIcon
                  name="chevronRight"
                  size={14}
                  color={colors.tertiaryText}
                />
              </Pressable>
              {idx < autocompleteSuggestions.length - 1 && (
                <View
                  style={[
                    styles.autocompleteDivider,
                    { backgroundColor: colors.divider },
                  ]}
                />
              )}
            </View>
          ))}
        </View>
      )}

      {/* Loading Indicator */}
      {loading && (
        <View style={styles.stateBox}>
          <ActivityIndicator size="small" color={colors.accent} />
          <Text style={[typography.bodySmall, { color: colors.secondaryText }]}>
            {t('dictionarySearching')}
          </Text>
        </View>
      )}

      {/* Error State (Not Found / Offline) */}
      {!loading && errorKind && (
        <View
          style={[
            styles.errorCard,
            { backgroundColor: colors.surfaceSubtle, borderRadius: radius.lg },
          ]}
        >
          <LingoIcon
            name={errorKind === 'offline' ? 'info' : 'bookOpen'}
            size={24}
            color={colors.accent}
          />
          <Text
            style={[
              typography.h3,
              { color: colors.primaryText, textAlign: 'center' },
            ]}
          >
            {errorKind === 'offline'
              ? t('dictionaryOfflineTitle')
              : t('dictionaryNotFoundTitle')}
          </Text>
          <Text
            style={[
              typography.bodySmall,
              { color: colors.secondaryText, textAlign: 'center' },
            ]}
          >
            {errorKind === 'offline'
              ? t('dictionaryOfflineDesc')
              : t('dictionaryNotFoundDesc')}
          </Text>
          {suggestedEnglish && (
            <Button
              label={`${t('dictionaryTryWord')} ${suggestedEnglish}`}
              variant="secondary"
              size="sm"
              onPress={() => runLookup(suggestedEnglish)}
            />
          )}
        </View>
      )}

      {/* Dictionary Entry Result */}
      {!loading && entry && (
        <Animated.View style={[styles.resultStack, resultAnimStyle]}>
          {/* Word Header Card */}
          <View
            style={[
              styles.wordHeroCard,
              {
                backgroundColor: colors.surfaceSubtle,
                borderRadius: radius.lg,
              },
            ]}
          >
            <View style={styles.heroTopRow}>
              <View
                style={[
                  styles.sourcePill,
                  {
                    backgroundColor:
                      entry.source === 'library'
                        ? colors.softSuccess
                        : colors.softAccent,
                    borderRadius: radius.pill,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.sourceText,
                    {
                      color:
                        entry.source === 'library'
                          ? colors.success
                          : colors.accentText,
                    },
                  ]}
                >
                  {sourceBadgeLabel}
                </Text>
              </View>

              {entry.source === 'library' && (
                <Pressable
                  onPress={() => {
                    haptics.selection();
                    runLookup(entry.word, { forceOnline: true });
                  }}
                  style={({ pressed }) => [
                    styles.expandBtn,
                    { opacity: pressed ? 0.65 : 1 },
                  ]}
                >
                  <Text
                    style={[
                      typography.caption,
                      { color: colors.accentText, fontWeight: '600' },
                    ]}
                  >
                    {t('dictionaryExpandOnline')}
                  </Text>
                </Pressable>
              )}
            </View>

            <Text
              style={[
                typography.wordTitle,
                { color: colors.primaryText, marginTop: 4 },
              ]}
            >
              {entry.word}
            </Text>

            {entry.phonetic ? (
              <Text
                style={[
                  typography.phonetic,
                  { color: colors.secondaryText, marginTop: 2 },
                ]}
              >
                {entry.phonetic}
              </Text>
            ) : null}

            {/* US / UK Pronunciation Buttons */}
            <View style={styles.voiceRow}>
              {(['en-US', 'en-GB'] as const).map((acc) => {
                const active = speakingAccent === acc;
                return (
                  <Pressable
                    key={acc}
                    onPress={() => handleSpeak(acc)}
                    accessibilityRole="button"
                    accessibilityLabel={`Pronounce ${entry.word} ${acc}`}
                    style={({ pressed }) => [
                      styles.voiceChip,
                      {
                        backgroundColor: active
                          ? colors.softAccent
                          : colors.surface,
                        borderRadius: radius.pill,
                        opacity: pressed ? 0.78 : 1,
                      },
                    ]}
                  >
                    <LingoIcon
                      name={active ? 'pause' : 'volume'}
                      size={15}
                      color={active ? colors.accentText : colors.primaryText}
                    />
                    <Text
                      style={[
                        typography.caption,
                        {
                          color: active ? colors.accentText : colors.primaryText,
                          fontWeight: '600',
                        },
                      ]}
                    >
                      {acc === 'en-US'
                        ? t('dictionaryUsVoice')
                        : t('dictionaryUkVoice')}
                    </Text>
                    {active && (
                      <AudioWaveformBars active barCount={3} maxHeight={11} />
                    )}
                  </Pressable>
                );
              })}
            </View>

            {/* Vietnamese Meaning Highlight */}
            {entry.vietnameseMeaning ? (
              <View
                style={[
                  styles.viBox,
                  {
                    backgroundColor: isDark
                      ? 'rgba(232, 139, 72, 0.14)'
                      : colors.softAccent,
                    borderRadius: radius.md,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.miniLabel,
                    { color: colors.accentText },
                  ]}
                >
                  {t('meaning')}
                </Text>
                <Text
                  style={[
                    typography.h3,
                    { color: colors.primaryText, marginTop: 2 },
                  ]}
                >
                  {entry.vietnameseMeaning}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Save to Book Action Box */}
          <View
            style={[
              styles.savePanel,
              {
                backgroundColor: colors.surfaceSubtle,
                borderRadius: radius.lg,
              },
            ]}
          >
            {existingLibraryWord ? (
              <View style={styles.savedStatusRow}>
                <View
                  style={[
                    styles.savedCheckCircle,
                    { backgroundColor: colors.softSuccess },
                  ]}
                >
                  <LingoIcon name="check" size={14} color={colors.success} />
                </View>
                <Text
                  style={[
                    typography.bodySmall,
                    { color: colors.primaryText, fontWeight: '600', flex: 1 },
                  ]}
                >
                  {savedBanner ??
                    `${t('dictionarySavedInLibrary')}${
                      existingLibraryWord.categoryName
                        ? ` · ${existingLibraryWord.categoryName}`
                        : ''
                    }`}
                </Text>
              </View>
            ) : (
              <View style={styles.savePickerStack}>
                <Text style={[styles.miniLabel, { color: colors.tertiaryText }]}>
                  {t('dictionaryChooseBook')}
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.bookChipsRow}
                >
                  {categories.map((cat) => (
                    <CategoryChip
                      key={cat.id}
                      label={cat.name}
                      selected={selectedBookName === cat.name}
                      onPress={() => setSelectedBookName(cat.name)}
                    />
                  ))}
                </ScrollView>
                <Button
                  label={t('dictionarySaveToBook')}
                  variant="primary"
                  size="sm"
                  leftIcon="plus"
                  loading={saving}
                  onPress={handleSaveToBook}
                  fullWidth
                />
              </View>
            )}
          </View>

          {/* Meanings & Definitions by Part of Speech */}
          <View style={styles.meaningsStack}>
            <Text style={[styles.miniLabel, { color: colors.tertiaryText }]}>
              {t('dictionaryDefinitions')}
            </Text>
            {entry.meanings.map((group, gIdx) => (
              <View
                key={`${group.partOfSpeech}-${gIdx}`}
                style={[
                  styles.meaningCard,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderRadius: radius.lg,
                  },
                ]}
              >
                <View
                  style={[
                    styles.posBadge,
                    {
                      backgroundColor: colors.softAccent,
                      borderRadius: radius.pill,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.caption,
                      { color: colors.accentText, fontWeight: '700' },
                    ]}
                  >
                    {group.partOfSpeech}
                  </Text>
                </View>

                <View style={styles.defsList}>
                  {group.definitions.map((def, dIdx) => (
                    <View key={dIdx} style={styles.defRow}>
                      <Text
                        style={[
                          typography.caption,
                          styles.defIndex,
                          { color: colors.accent },
                        ]}
                      >
                        {dIdx + 1}.
                      </Text>
                      <View style={styles.flex1}>
                        <Text
                          style={[
                            typography.bodySmall,
                            { color: colors.primaryText, lineHeight: 20 },
                          ]}
                        >
                          {def.definition}
                        </Text>
                        {def.example ? (
                          <Text
                            style={[
                              typography.caption,
                              styles.exampleItalic,
                              { color: colors.secondaryText },
                            ]}
                          >
                            “{def.example}”
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            ))}
          </View>

          {/* Interactive Synonyms */}
          {entry.synonyms.length > 0 && (
            <View style={styles.relGroup}>
              <Text style={[styles.miniLabel, { color: colors.tertiaryText }]}>
                {t('synonyms')}
              </Text>
              <View style={styles.chipWrap}>
                {entry.synonyms.map((syn) => (
                  <CategoryChip
                    key={syn}
                    label={syn}
                    onPress={() => runLookup(syn)}
                  />
                ))}
              </View>
            </View>
          )}

          {/* Interactive Antonyms */}
          {entry.antonyms.length > 0 && (
            <View style={styles.relGroup}>
              <Text style={[styles.miniLabel, { color: colors.tertiaryText }]}>
                {t('antonyms')}
              </Text>
              <View style={styles.chipWrap}>
                {entry.antonyms.map((ant) => (
                  <CategoryChip
                    key={ant}
                    label={ant}
                    onPress={() => runLookup(ant)}
                  />
                ))}
              </View>
            </View>
          )}
        </Animated.View>
      )}

      {/* Idle State: Recent Lookups + Try Sample Words */}
      {!loading && !entry && !errorKind && (
        <View style={styles.idleStack}>
          {history.length > 0 ? (
            <View style={styles.relGroup}>
              <View style={styles.historyHeader}>
                <Text style={[styles.miniLabel, { color: colors.tertiaryText }]}>
                  {t('dictionaryRecentLookups')}
                </Text>
                <Pressable onPress={handleClearHistory} hitSlop={HIT_SLOP}>
                  <Text
                    style={[
                      typography.caption,
                      { color: colors.secondaryText, fontWeight: '600' },
                    ]}
                  >
                    {t('dictionaryClearHistory')}
                  </Text>
                </Pressable>
              </View>

              <View style={styles.historyList}>
                {history.slice(0, 8).map((item) => (
                  <Pressable
                    key={item.word}
                    onPress={() => {
                      haptics.selection();
                      runLookup(item.word);
                    }}
                    style={({ pressed }) => [
                      styles.historyRow,
                      {
                        backgroundColor: pressed
                          ? colors.softAccent
                          : colors.surfaceSubtle,
                        borderRadius: radius.md,
                      },
                    ]}
                  >
                    <View style={styles.flex1}>
                      <View style={styles.historyTitleLine}>
                        <Text
                          style={[
                            typography.body,
                            {
                              color: colors.primaryText,
                              fontFamily: FONT_FAMILIES.serif,
                              fontWeight: '700',
                            },
                          ]}
                        >
                          {item.word}
                        </Text>
                        {item.phonetic ? (
                          <Text
                            style={[
                              typography.caption,
                              { color: colors.tertiaryText },
                            ]}
                          >
                            {item.phonetic}
                          </Text>
                        ) : null}
                      </View>
                      {item.vietnameseMeaning ? (
                        <Text
                          style={[
                            typography.caption,
                            { color: colors.secondaryText },
                          ]}
                          numberOfLines={1}
                        >
                          {item.vietnameseMeaning}
                        </Text>
                      ) : null}
                    </View>
                    <LingoIcon
                      name="chevronRight"
                      size={15}
                      color={colors.tertiaryText}
                    />
                  </Pressable>
                ))}
              </View>
            </View>
          ) : (
            <View
              style={[
                styles.emptyHintBox,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderRadius: radius.lg,
                },
              ]}
            >
              <LingoIcon name="bookOpen" size={24} color={colors.accent} />
              <Text
                style={[
                  typography.bodySmall,
                  { color: colors.secondaryText, textAlign: 'center' },
                ]}
              >
                {t('dictionaryEmptyHint')}
              </Text>
              <View style={styles.sampleWrap}>
                {SAMPLE_WORDS.map((w) => (
                  <CategoryChip
                    key={w}
                    label={w}
                    onPress={() => runLookup(w)}
                  />
                ))}
              </View>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

function AnimatedDictionaryShell({
  initialQuery,
  onFinishClose,
}: {
  initialQuery?: string;
  onFinishClose: () => void;
}) {
  const { colors, typography, radius, cardShadow, isDark } = useTheme();
  const { isTablet, height } = useResponsiveLayout();
  const insets = useSafeAreaInsets();
  const haptics = useAppHaptics();
  const { t } = useI18n();

  const closingRef = useRef(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const backdrop = useSharedValue(0);
  const sheet = useSharedValue(0);
  const content = useSharedValue(0);
  const shimmer = useSharedValue(0);
  const iconPop = useSharedValue(0);

  useEffect(() => {
    backdrop.set(
      withTiming(1, { duration: 240, easing: Easing.out(Easing.quad) })
    );
    sheet.set(
      withSpring(1, {
        damping: 22,
        stiffness: 255,
        mass: 0.82,
      })
    );
    content.set(
      withDelay(
        55,
        withTiming(1, { duration: 230, easing: Easing.out(Easing.cubic) })
      )
    );
    shimmer.set(
      withDelay(
        90,
        withTiming(1, {
          duration: 680,
          easing: Easing.bezier(0.22, 1, 0.36, 1),
        })
      )
    );
    iconPop.set(
      withDelay(
        60,
        withSpring(1, { damping: 14, stiffness: 270, mass: 0.72 })
      )
    );

    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, [backdrop, content, iconPop, sheet, shimmer]);

  const animateClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    haptics.selection();
    stopSpeech();

    content.set(withTiming(0, { duration: 125, easing: Easing.in(Easing.quad) }));
    sheet.set(
      withTiming(0, {
        duration: 215,
        easing: Easing.in(Easing.cubic),
      })
    );
    backdrop.set(
      withTiming(0, {
        duration: 220,
        easing: Easing.in(Easing.quad),
      })
    );

    closeTimerRef.current = setTimeout(() => {
      onFinishClose();
    }, 225);
  }, [backdrop, content, haptics, onFinishClose, sheet]);

  // Support Escape key to trigger animated close on Web / iPad hardware keyboard
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        animateClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [animateClose]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdrop.get(),
  }));

  const sheetAnimStyle = useAnimatedStyle(() => {
    const p = sheet.get();
    if (isTablet) {
      return {
        opacity: interpolate(p, [0, 0.3, 1], [0, 0.92, 1]),
        transform: [
          { scale: interpolate(p, [0, 1], [0.91, 1]) },
          { translateY: interpolate(p, [0, 1], [24, 0]) },
        ],
      };
    }
    return {
      opacity: interpolate(p, [0, 0.2, 1], [0, 0.96, 1]),
      transform: [
        { translateY: interpolate(p, [0, 1], [110, 0]) },
        { scale: interpolate(p, [0, 1], [0.965, 1]) },
      ],
    };
  }, [isTablet]);

  const contentAnimStyle = useAnimatedStyle(() => {
    const c = content.get();
    return {
      opacity: c,
      transform: [{ translateY: interpolate(c, [0, 1], [12, 0]) }],
    };
  });

  const shimmerStyle = useAnimatedStyle(() => {
    const s = shimmer.get();
    return {
      opacity: interpolate(s, [0, 0.25, 0.8, 1], [0, 0.85, 0.45, 0]),
      transform: [{ translateX: interpolate(s, [0, 1], [-220, 460]) }],
    };
  });

  const iconAnimStyle = useAnimatedStyle(() => {
    const k = iconPop.get();
    return {
      transform: [
        { scale: interpolate(k, [0, 1], [0.65, 1]) },
        { rotate: `${interpolate(k, [0, 1], [-18, 0])}deg` },
      ],
    };
  });

  const maxSheetHeight = isTablet
    ? Math.round(height * 0.85)
    : Math.min(Math.round(height * 0.92), Math.max(440, height - insets.top - 12));
  const bottomInsetPad = isTablet ? 20 : Math.max(insets.bottom, 16) + 12;

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      supportedOrientations={[
        'portrait',
        'portrait-upside-down',
        'landscape',
        'landscape-left',
        'landscape-right',
      ]}
      onRequestClose={animateClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[
          styles.modalBackdrop,
          isTablet ? styles.modalBackdropCentered : styles.modalBackdropBottom,
        ]}
      >
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: isDark
                ? 'rgba(6, 5, 4, 0.72)'
                : colors.overlay,
            },
            backdropStyle,
          ]}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={animateClose}
            accessibilityRole="button"
            accessibilityLabel="Close dictionary"
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.modalSheet,
            cardShadow,
            isTablet
              ? {
                  width: '100%',
                  maxWidth: 640,
                  borderRadius: radius.xl,
                  maxHeight: maxSheetHeight,
                }
              : {
                  width: '100%',
                  borderTopLeftRadius: radius.xl,
                  borderTopRightRadius: radius.xl,
                  maxHeight: maxSheetHeight,
                },
            { backgroundColor: colors.surface },
            sheetAnimStyle,
          ]}
          accessibilityViewIsModal
        >
          {/* Warm Top Shimmer Sweep on Open */}
          <Animated.View
            style={[
              styles.modalShimmerBeam,
              { backgroundColor: colors.accent },
              shimmerStyle,
            ]}
          />

          {!isTablet && (
            <View style={styles.modalHandleWrap}>
              <View
                style={[styles.modalHandle, { backgroundColor: colors.divider }]}
              />
            </View>
          )}

          {/* Editorial Modal Header */}
          <View
            style={[
              styles.modalHeader,
              { borderBottomColor: colors.divider },
            ]}
          >
            <Animated.View
              style={[
                styles.modalIconBadge,
                { backgroundColor: colors.softAccent },
                iconAnimStyle,
              ]}
            >
              <LingoIcon name="bookOpen" size={18} color={colors.accentText} />
            </Animated.View>

            <View style={styles.modalHeaderCopy}>
              <Text
                style={[typography.h2, { color: colors.primaryText }]}
                numberOfLines={1}
              >
                {t('dictionary')}
              </Text>
              <Text
                style={[typography.bodySmall, { color: colors.secondaryText }]}
                numberOfLines={1}
              >
                {t('dictionarySubtitle')}
              </Text>
            </View>

            <IconButton
              icon="close"
              size="sm"
              variant="subtle"
              onPress={animateClose}
              accessibilityLabel="Close dictionary"
            />
          </View>

          <Animated.View style={[styles.modalBodyWrap, contentAnimStyle]}>
            <ScrollView
              style={styles.modalScroll}
              contentContainerStyle={[
                styles.modalScrollContent,
                { paddingBottom: bottomInsetPad },
              ]}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled
            >
              <DictionaryBody initialQuery={initialQuery} />
            </ScrollView>
          </Animated.View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function DictionaryModal({
  visible,
  initialQuery,
  onClose,
}: DictionaryModalProps) {
  if (!visible) return null;

  return (
    <AnimatedDictionaryShell
      initialQuery={initialQuery}
      onFinishClose={onClose}
    />
  );
}

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
  },
  modalBackdropBottom: {
    justifyContent: 'flex-end',
  },
  modalBackdropCentered: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalSheet: {
    overflow: 'hidden',
    position: 'relative',
  },
  modalShimmerBeam: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 150,
    height: 2.5,
    borderRadius: 2,
    pointerEvents: 'none',
    zIndex: 4,
  },
  modalHandleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 2,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  modalIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalHeaderCopy: {
    flex: 1,
    gap: 2,
  },
  modalBodyWrap: {
    flexShrink: 1,
  },
  modalScroll: {
    flexShrink: 1,
    flexGrow: 0,
  },
  modalScrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  flex1: { flex: 1 },
  root: {
    gap: 14,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inputShell: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    minHeight: 44,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 9,
  },
  clearBtn: {
    padding: 4,
  },
  lookupBtn: {
    alignSelf: 'center',
  },
  autocompleteBox: {
    overflow: 'hidden',
    paddingVertical: 4,
  },
  autocompleteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
  },
  autocompleteCopy: {
    flex: 1,
    gap: 1,
  },
  suggestWordText: {
    fontSize: 15,
    fontWeight: '500',
  },
  autocompleteDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 39,
  },
  stateBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    gap: 10,
  },
  errorCard: {
    alignItems: 'center',
    padding: 22,
    gap: 8,
  },
  resultStack: {
    gap: 14,
  },
  wordHeroCard: {
    padding: 16,
    gap: 6,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sourcePill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  sourceText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  expandBtn: {
    paddingVertical: 2,
    paddingHorizontal: 4,
  },
  voiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  voiceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    gap: 6,
  },
  viBox: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 10,
  },
  miniLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  savePanel: {
    padding: 14,
  },
  savedStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  savedCheckCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  savePickerStack: {
    gap: 10,
  },
  bookChipsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  meaningsStack: {
    gap: 10,
  },
  meaningCard: {
    padding: 14,
    gap: 10,
  },
  posBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  defsList: {
    gap: 10,
  },
  defRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  defIndex: {
    fontWeight: '700',
    marginTop: 2,
    width: 16,
  },
  exampleItalic: {
    fontFamily: FONT_FAMILIES.serif,
    fontStyle: 'italic',
    marginTop: 4,
    lineHeight: 18,
  },
  relGroup: {
    gap: 8,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  idleStack: {
    gap: 12,
  },
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  historyList: {
    gap: 8,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 10,
  },
  historyTitleLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  emptyHintBox: {
    alignItems: 'center',
    padding: 22,
    gap: 12,
  },
  sampleWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
});
