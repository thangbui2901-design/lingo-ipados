import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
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
import { getBookTheme } from '@/components/vocabulary/EditorialBookCard';
import { useStudyState } from '@/context';
import type { EditorialWordRecord } from '@/data/editorialStarterData';
import { useAppHaptics, useResponsiveLayout } from '@/hooks';
import { useI18n } from '@/i18n';
import { speakEnglish } from '@/services/speech';
import { FONT_FAMILIES, useTheme } from '@/theme';

export interface SpotlightSearchModalProps {
  visible: boolean;
  onClose: () => void;
  onLookupDictionary?: (query?: string) => void;
}

function AnimatedPreviewCard({
  word,
  accent,
}: {
  word: EditorialWordRecord;
  accent: 'en-US' | 'en-GB';
}) {
  const { colors, typography, radius } = useTheme();
  const reveal = useSharedValue(0);

  useEffect(() => {
    reveal.set(0);
    reveal.set(
      withSpring(1, { damping: 20, stiffness: 280, mass: 0.72 })
    );
  }, [reveal, word.id]);

  const animStyle = useAnimatedStyle(() => {
    const p = reveal.get();
    return {
      opacity: p,
      transform: [
        { translateY: interpolate(p, [0, 1], [-10, 0]) },
        { scale: interpolate(p, [0, 1], [0.96, 1]) },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        styles.previewBox,
        {
          backgroundColor: colors.surfaceSubtle,
          borderRadius: radius.lg,
        },
        animStyle,
      ]}
    >
      <View style={styles.previewHeader}>
        <View style={styles.flex1}>
          <Text style={[typography.h2, { color: colors.primaryText }]}>
            {word.word}
          </Text>
          <Text style={[typography.phonetic, { color: colors.secondaryText }]}>
            {word.phonetic} · {word.partOfSpeech}
          </Text>
        </View>
        <Pressable
          onPress={() => speakEnglish(word.word, { accent })}
          style={[styles.speakMini, { backgroundColor: colors.softAccent }]}
          accessibilityRole="button"
          accessibilityLabel={`Pronounce ${word.word}`}
        >
          <LingoIcon name="volume" size={17} color={colors.accentText} />
        </Pressable>
      </View>

      <Text style={[typography.body, { color: colors.primaryText, fontWeight: '600' }]}>
        {word.meaning}
      </Text>
      {word.definition ? (
        <Text style={[typography.bodySmall, { color: colors.secondaryText }]}>
          {word.definition}
        </Text>
      ) : null}
      {word.example ? (
        <Text
          style={[
            typography.bodySmall,
            styles.previewExample,
            { color: colors.secondaryText },
          ]}
        >
          “{word.example}”
        </Text>
      ) : null}
    </Animated.View>
  );
}

/**
 * macOS Sequoia / Raycast-grade Spotlight Overlay:
 * Elastic spring drop-in, silky animated exit (never snaps off abruptly),
 * sweeping warm top shimmer beam, animated search lens, and fluid dictionary preview.
 */
function SpotlightBody({
  onFinishClose,
  onLookupDictionary,
}: {
  onFinishClose: () => void;
  onLookupDictionary?: (query?: string) => void;
}) {
  const router = useRouter();
  const { colors, typography, radius, isDark, setThemeMode } = useTheme();
  const { height: winHeight, isLandscape } = useResponsiveLayout();
  const insets = useSafeAreaInsets();
  const haptics = useAppHaptics();
  const { t } = useI18n();
  const {
    words,
    categories,
    settings,
    setPendingOpenBookId,
    updateSettings,
  } = useStudyState();

  const [query, setQuery] = useState('');
  const [previewWord, setPreviewWord] = useState<EditorialWordRecord | null>(null);
  const closingRef = useRef(false);

  const backdrop = useSharedValue(0);
  const panel = useSharedValue(0);
  const resultsFade = useSharedValue(0);
  const shimmer = useSharedValue(0);
  const lensPulse = useSharedValue(0);

  useEffect(() => {
    backdrop.set(
      withTiming(1, { duration: 240, easing: Easing.out(Easing.quad) })
    );
    panel.set(
      withSpring(1, { damping: 19, stiffness: 255, mass: 0.78 })
    );
    resultsFade.set(
      withDelay(
        70,
        withTiming(1, { duration: 240, easing: Easing.out(Easing.cubic) })
      )
    );
    shimmer.set(
      withDelay(
        90,
        withTiming(1, { duration: 640, easing: Easing.bezier(0.22, 1, 0.36, 1) })
      )
    );
    lensPulse.set(
      withSpring(1, { damping: 14, stiffness: 260, mass: 0.7 })
    );
  }, [backdrop, lensPulse, panel, resultsFade, shimmer]);

  const animateClose = useCallback(
    (afterClose?: () => void) => {
      if (closingRef.current) return;
      closingRef.current = true;
      backdrop.set(withTiming(0, { duration: 185, easing: Easing.in(Easing.quad) }));
      panel.set(withTiming(0, { duration: 175, easing: Easing.in(Easing.cubic) }));
      resultsFade.set(withTiming(0, { duration: 120 }));
      setTimeout(() => {
        onFinishClose();
        afterClose?.();
      }, 190);
    },
    [backdrop, onFinishClose, panel, resultsFade]
  );

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdrop.get(),
  }));

  const panelStyle = useAnimatedStyle(() => {
    const p = panel.get();
    return {
      opacity: interpolate(p, [0, 0.35, 1], [0, 0.9, 1]),
      transform: [
        { translateY: interpolate(p, [0, 1], [-28, 0]) },
        { scale: interpolate(p, [0, 1], [0.9, 1]) },
      ],
    };
  });

  const resultsStyle = useAnimatedStyle(() => {
    const r = resultsFade.get();
    return {
      opacity: r,
      transform: [{ translateY: interpolate(r, [0, 1], [10, 0]) }],
    };
  });

  const shimmerStyle = useAnimatedStyle(() => {
    const s = shimmer.get();
    return {
      opacity: interpolate(s, [0, 0.25, 0.8, 1], [0, 0.9, 0.5, 0]),
      transform: [{ translateX: interpolate(s, [0, 1], [-220, 420]) }],
    };
  });

  const lensStyle = useAnimatedStyle(() => {
    const l = lensPulse.get();
    return {
      transform: [
        { scale: interpolate(l, [0, 1], [0.65, 1]) },
        { rotate: `${interpolate(l, [0, 1], [-24, 0])}deg` },
      ],
    };
  });

  const trimmed = query.trim().toLowerCase();

  const matchingBooks = useMemo(() => {
    if (!trimmed) return categories.slice(0, 4);
    return categories
      .filter(
        (c) =>
          c.name.toLowerCase().includes(trimmed) ||
          c.description.toLowerCase().includes(trimmed)
      )
      .slice(0, 5);
  }, [categories, trimmed]);

  const matchingWords = useMemo(() => {
    if (!trimmed) return [];
    return words
      .filter(
        (w) =>
          w.word.toLowerCase().includes(trimmed) ||
          w.meaning.toLowerCase().includes(trimmed) ||
          w.phonetic.toLowerCase().includes(trimmed) ||
          w.definition.toLowerCase().includes(trimmed)
      )
      .slice(0, 10);
  }, [trimmed, words]);

  const bookCounts = useMemo(() => {
    const map = new Map<number, number>();
    const nameToId = new Map<string, number>();
    for (const c of categories) {
      nameToId.set(c.name, c.id);
    }
    for (const w of words) {
      const id =
        w.categoryId ??
        (w.categoryName ? nameToId.get(w.categoryName) : undefined) ??
        null;
      if (id !== null) map.set(id, (map.get(id) ?? 0) + 1);
    }
    return map;
  }, [categories, words]);

  const handleOpenBook = (bookId: number) => {
    haptics.selection();
    animateClose(() => {
      setPendingOpenBookId(bookId);
      router.navigate('/(main)/vocabulary');
    });
  };

  const handleQuickAction = (
    action: 'dictionary' | 'review' | 'vocabulary' | 'progress' | 'theme'
  ) => {
    haptics.selection();
    if (action === 'dictionary') {
      animateClose(() => {
        onLookupDictionary?.();
      });
      return;
    }
    if (action === 'theme') {
      const next = isDark ? 'light' : 'dark';
      animateClose(() => {
        setThemeMode(next, { animate: true });
        updateSettings({ themeMode: next });
      });
      return;
    }
    animateClose(() => {
      router.navigate(`/(main)/${action}`);
    });
  };

  const handleLookupQueryInDictionary = () => {
    if (!onLookupDictionary) return;
    const term = query.trim();
    haptics.selection();
    animateClose(() => {
      onLookupDictionary(term || undefined);
    });
  };

  const panelShadow =
    Platform.OS === 'ios'
      ? {
          shadowColor: '#000000',
          shadowOffset: { width: 0, height: 22 },
          shadowOpacity: isDark ? 0.6 : 0.26,
          shadowRadius: 38,
        }
      : Platform.OS === 'android'
        ? { elevation: 18 }
        : ({
            boxShadow: isDark
              ? '0px 28px 72px rgba(0, 0, 0, 0.72), 0px 0px 1px rgba(255, 252, 247, 0.14)'
              : '0px 26px 64px rgba(25, 22, 18, 0.24), 0px 0px 1px rgba(25, 22, 18, 0.08)',
          } as object);

  const topPad = isLandscape
    ? Math.max(insets.top, 8) + 10
    : Math.max(insets.top, 24) + 34;
  const maxResultsHeight = isLandscape
    ? Math.max(140, winHeight - topPad - 104)
    : 420;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[
        styles.overlayRoot,
        {
          paddingTop: topPad,
          paddingLeft: Math.max(insets.left, 16),
          paddingRight: Math.max(insets.right, 16),
        },
      ]}
    >
      {/* Dimmed Backdrop */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: isDark ? 'rgba(6, 5, 4, 0.68)' : 'rgba(22, 19, 15, 0.38)' },
          backdropStyle,
        ]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => animateClose()}
          accessibilityRole="button"
          accessibilityLabel="Close Spotlight Search"
        />
      </Animated.View>

      {/* macOS Spotlight Floating Command Box */}
      <Animated.View
        style={[
          styles.panel,
          panelShadow,
          {
            backgroundColor: isDark ? '#24201D' : '#FFFCF7',
            borderRadius: 24,
          },
          panelStyle,
        ]}
      >
        {/* Top Luminous Shimmer Sweep */}
        <Animated.View
          style={[
            styles.shimmerBeam,
            { backgroundColor: colors.accent },
            shimmerStyle,
          ]}
        />

        {/* Spotlight Top Search Bar */}
        <View style={styles.inputBar}>
          <Animated.View style={lensStyle}>
            <LingoIcon name="search" size={21} color={colors.accent} strokeWidth={2} />
          </Animated.View>
          <TextInput
            value={query}
            onChangeText={(txt) => {
              setQuery(txt);
              setPreviewWord(null);
            }}
            placeholder={t('spotlightPlaceholder')}
            placeholderTextColor={colors.tertiaryText}
            autoFocus
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={() => {
              if (trimmed && onLookupDictionary) {
                handleLookupQueryInDictionary();
              }
            }}
            style={[
              styles.spotlightInput,
              { color: colors.primaryText },
            ]}
          />
          {query.length > 0 ? (
            <Pressable
              onPress={() => {
                setQuery('');
                setPreviewWord(null);
              }}
              accessibilityRole="button"
              accessibilityLabel="Clear"
              style={[styles.escBadge, { backgroundColor: colors.surfaceSubtle }]}
            >
              <LingoIcon name="close" size={14} color={colors.secondaryText} />
            </Pressable>
          ) : (
            <Pressable
              onPress={() => animateClose()}
              accessibilityRole="button"
              accessibilityLabel="Close"
              style={[styles.escBadge, { backgroundColor: colors.surfaceSubtle }]}
            >
              <Text style={[styles.escText, { color: colors.tertiaryText }]}>
                ESC
              </Text>
            </Pressable>
          )}
        </View>

        <View style={[styles.hairline, { backgroundColor: colors.divider }]} />

        {/* Animated Results Container */}
        <Animated.View style={[styles.resultsWrap, resultsStyle]}>
          <ScrollView
            style={[styles.resultsScroll, { maxHeight: maxResultsHeight }]}
            contentContainerStyle={styles.resultsContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {previewWord && (
              <AnimatedPreviewCard
                word={previewWord}
                accent={settings.pronunciationAccent}
              />
            )}

            {trimmed.length > 0 && onLookupDictionary && (
              <View style={styles.group}>
                <Pressable
                  onPress={handleLookupQueryInDictionary}
                  accessibilityRole="button"
                  accessibilityLabel={`${t('lookupInDictionary')}: ${query.trim()}`}
                  style={({ pressed }) => [
                    styles.resultRow,
                    {
                      backgroundColor: pressed
                        ? colors.softAccent
                        : colors.surfaceSubtle,
                      borderRadius: radius.md,
                    },
                  ]}
                >
                  <View style={[styles.rowIcon, { backgroundColor: colors.softAccent }]}>
                    <LingoIcon name="bookOpen" size={16} color={colors.accentText} />
                  </View>
                  <View style={styles.flex1}>
                    <Text
                      style={[
                        typography.bodySmall,
                        { color: colors.primaryText, fontWeight: '600' },
                      ]}
                      numberOfLines={1}
                    >
                      {t('lookupInDictionary')}: “{query.trim()}”
                    </Text>
                  </View>
                  <LingoIcon name="chevronRight" size={15} color={colors.accentText} />
                </Pressable>
              </View>
            )}

            {!trimmed && (
              <View style={styles.group}>
                <Text style={[styles.groupLabel, { color: colors.tertiaryText }]}>
                  {t('spotlightQuickActions')}
                </Text>
                {(
                  [
                    { id: 'dictionary', icon: 'bookOpen', label: t('dictionary') },
                    { id: 'review', icon: 'layers', label: t('startFlashcards') },
                    { id: 'vocabulary', icon: 'vocabulary', label: t('bookshelfTitle') },
                    { id: 'progress', icon: 'progress', label: t('progressTitle') },
                    {
                      id: 'theme',
                      icon: isDark ? 'sun' : 'moon',
                      label: isDark ? t('themeLightTitle') : t('themeDarkTitle'),
                    },
                  ] as const
                ).map((act) => (
                  <Pressable
                    key={act.id}
                    onPress={() => handleQuickAction(act.id)}
                    style={({ pressed }) => [
                      styles.resultRow,
                      {
                        backgroundColor: pressed ? colors.softAccent : 'transparent',
                        borderRadius: radius.md,
                      },
                    ]}
                  >
                    <View style={[styles.rowIcon, { backgroundColor: colors.surfaceSubtle }]}>
                      <LingoIcon name={act.icon} size={16} color={colors.primaryText} />
                    </View>
                    <Text style={[typography.body, { color: colors.primaryText, flex: 1 }]}>
                      {act.label}
                    </Text>
                    <LingoIcon name="chevronRight" size={15} color={colors.tertiaryText} />
                  </Pressable>
                ))}
              </View>
            )}

            {matchingBooks.length > 0 && (
              <View style={styles.group}>
                <Text style={[styles.groupLabel, { color: colors.tertiaryText }]}>
                  {t('spotlightBooks')}
                </Text>
                {matchingBooks.map((book) => {
                  const globalIdx = categories.findIndex((c) => c.id === book.id);
                  const bookTheme = getBookTheme(Math.max(0, globalIdx));
                  const cnt = bookCounts.get(book.id) ?? 0;
                  return (
                    <Pressable
                      key={book.id}
                      onPress={() => handleOpenBook(book.id)}
                      style={({ pressed }) => [
                        styles.resultRow,
                        {
                          backgroundColor: pressed ? colors.softAccent : 'transparent',
                          borderRadius: radius.md,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.miniBookSwatch,
                          { backgroundColor: bookTheme.cover },
                        ]}
                      >
                        <View
                          style={[
                            styles.miniBookSpine,
                            { backgroundColor: bookTheme.spine },
                          ]}
                        />
                      </View>
                      <Text
                        style={[typography.body, { color: colors.primaryText, flex: 1 }]}
                        numberOfLines={1}
                      >
                        {book.name}
                      </Text>
                      <Text style={[typography.caption, { color: colors.tertiaryText }]}>
                        {cnt} {t('words')}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}

            {matchingWords.length > 0 && (
              <View style={styles.group}>
                <Text style={[styles.groupLabel, { color: colors.tertiaryText }]}>
                  {t('spotlightWords')}
                </Text>
                {matchingWords.map((w) => {
                  const selected = previewWord?.id === w.id;
                  return (
                    <Pressable
                      key={w.id}
                      onPress={() => {
                        haptics.selection();
                        setPreviewWord(w);
                      }}
                      style={({ pressed }) => [
                        styles.resultRow,
                        {
                          backgroundColor:
                            selected || pressed ? colors.softAccent : 'transparent',
                          borderRadius: radius.md,
                        },
                      ]}
                    >
                      <View style={styles.flex1}>
                        <View style={styles.wordTitleLine}>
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
                            {w.word}
                          </Text>
                          <Text style={[typography.caption, { color: colors.tertiaryText }]}>
                            {w.phonetic}
                          </Text>
                        </View>
                        <Text
                          style={[typography.caption, { color: colors.secondaryText }]}
                          numberOfLines={1}
                        >
                          {w.meaning}
                        </Text>
                      </View>

                      <Pressable
                        onPress={() =>
                          speakEnglish(w.word, {
                            accent: settings.pronunciationAccent,
                          })
                        }
                        accessibilityRole="button"
                        accessibilityLabel={`Pronounce ${w.word}`}
                        style={styles.inlineSpeak}
                      >
                        <LingoIcon name="volume" size={16} color={colors.secondaryText} />
                      </Pressable>
                    </Pressable>
                  );
                })}
              </View>
            )}

            {trimmed.length > 0 &&
              matchingBooks.length === 0 &&
              matchingWords.length === 0 && (
                <View style={styles.emptyWrap}>
                  <Text style={[typography.bodySmall, { color: colors.tertiaryText }]}>
                    {t('spotlightNoResults')}
                  </Text>
                </View>
              )}
          </ScrollView>
        </Animated.View>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

export function SpotlightSearchModal({
  visible,
  onClose,
  onLookupDictionary,
}: SpotlightSearchModalProps) {
  if (!visible) return null;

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
      onRequestClose={onClose}
    >
      <SpotlightBody
        onFinishClose={onClose}
        onLookupDictionary={onLookupDictionary}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  overlayRoot: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  panel: {
    width: '100%',
    maxWidth: 580,
    maxHeight: '76%',
    overflow: 'hidden',
    position: 'relative',
  },
  shimmerBeam: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 180,
    height: 2.5,
    borderRadius: 2,
    pointerEvents: 'none',
    zIndex: 5,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 15,
    gap: 12,
  },
  spotlightInput: {
    flex: 1,
    fontSize: 18,
    paddingVertical: 4,
  },
  escBadge: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  escText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  hairline: {
    height: StyleSheet.hairlineWidth,
  },
  resultsWrap: {
    flexShrink: 1,
  },
  resultsScroll: {
    maxHeight: 420,
  },
  resultsContent: {
    padding: 12,
    gap: 14,
  },
  previewBox: {
    padding: 14,
    gap: 6,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  speakMini: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewExample: {
    fontFamily: FONT_FAMILIES.serif,
    fontStyle: 'italic',
    marginTop: 2,
  },
  group: {
    gap: 2,
  },
  groupLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.9,
    paddingHorizontal: 10,
    marginBottom: 4,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 9,
    gap: 12,
  },
  rowIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniBookSwatch: {
    width: 24,
    height: 28,
    borderTopLeftRadius: 3,
    borderBottomLeftRadius: 3,
    borderTopRightRadius: 6,
    borderBottomRightRadius: 6,
    overflow: 'hidden',
  },
  miniBookSpine: {
    width: 6,
    height: '100%',
  },
  wordTitleLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  inlineSpeak: {
    padding: 6,
  },
  emptyWrap: {
    paddingVertical: 28,
    alignItems: 'center',
  },
});
