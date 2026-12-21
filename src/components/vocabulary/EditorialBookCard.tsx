import React from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { LingoIcon } from '@/components/icons';
import { useAppHaptics } from '@/hooks';
import { FONT_FAMILIES, HIT_SLOP, useTheme } from '@/theme';

export interface BookColorTheme {
  cover: string;
  spine: string;
  accent: string;
}

export const BOOK_COVER_THEMES: BookColorTheme[] = [
  { cover: '#C87246', spine: '#A65831', accent: '#FCE6D4' },
  { cover: '#342F2B', spine: '#221E1B', accent: '#EBD3BA' },
  { cover: '#52735D', spine: '#3E5947', accent: '#DFEFE4' },
  { cover: '#3D556E', spine: '#2C3F54', accent: '#DAE8F7' },
  { cover: '#B88640', spine: '#94692C', accent: '#FAECD0' },
  { cover: '#725064', spine: '#573B4B', accent: '#F4DFEB' },
  { cover: '#446870', spine: '#314F56', accent: '#D9EFF4' },
  { cover: '#84464B', spine: '#663337', accent: '#F7DCDE' },
];

export function getBookTheme(index: number): BookColorTheme {
  return BOOK_COVER_THEMES[Math.abs(index) % BOOK_COVER_THEMES.length];
}

export interface EditorialBookCardProps {
  bookId?: number;
  title: string;
  wordCount: number;
  masteredCount?: number;
  wordsLabel: string;
  themeIndex: number;
  onPress?: () => void;
  onPressBook?: (bookId: number) => void;
  onDeletePress?: () => void;
  onDeleteBook?: (bookId: number) => void;
  style?: StyleProp<ViewStyle>;
}

const LIGHT_BOOK_SHADOW: ViewStyle =
  Platform.OS === 'ios'
    ? {
        shadowColor: '#261D15',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.14,
        shadowRadius: 12,
      }
    : Platform.OS === 'android'
      ? { elevation: 4 }
      : ({
          boxShadow: '0px 6px 18px rgba(38, 29, 21, 0.13)',
        } as ViewStyle);

const DARK_BOOK_SHADOW: ViewStyle =
  Platform.OS === 'ios'
    ? {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.42,
        shadowRadius: 12,
      }
    : Platform.OS === 'android'
      ? { elevation: 4 }
      : ({
          boxShadow: '0px 8px 20px rgba(0, 0, 0, 0.44)',
        } as ViewStyle);

/**
 * Simple, minimal Editorial Hardcover Book folder — clean silhouette with a
 * subtle left spine band, Serif title, word count, and zero clutter or glow.
 */
export const EditorialBookCard = React.memo(function EditorialBookCard({
  bookId,
  title,
  wordCount,
  masteredCount = 0,
  wordsLabel,
  themeIndex,
  onPress,
  onPressBook,
  onDeletePress,
  onDeleteBook,
  style,
}: EditorialBookCardProps) {
  const { isDark } = useTheme();
  const haptics = useAppHaptics();
  const palette = getBookTheme(themeIndex);
  const bookShadow = isDark ? DARK_BOOK_SHADOW : LIGHT_BOOK_SHADOW;
  const masteryPct =
    wordCount > 0 ? Math.min(100, Math.round((masteredCount / wordCount) * 100)) : 0;
  const canDelete = Boolean(
    onDeletePress || (onDeleteBook && bookId !== undefined)
  );

  const triggerOpen = () => {
    haptics.lightImpact();
    if (onPressBook && bookId !== undefined) {
      onPressBook(bookId);
    } else {
      onPress?.();
    }
  };

  const triggerDelete = () => {
    if (!canDelete) return;
    if (onDeleteBook && bookId !== undefined) {
      onDeleteBook(bookId);
    } else {
      onDeletePress?.();
    }
  };

  return (
    <View style={[styles.bookShell, bookShadow, { backgroundColor: palette.cover }, style]}>
      {/* Clean Left Book Spine Band */}
      <View style={[styles.spineBand, { backgroundColor: palette.spine }]} />

      {/* Main Book Tap Area */}
      <Pressable
        onPress={triggerOpen}
        onLongPress={() => {
          if (!canDelete) return;
          haptics.mediumImpact();
          triggerDelete();
        }}
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${wordCount} ${wordsLabel}`}
        style={({ pressed }) => [
          styles.coverPressable,
          pressed && styles.pressedState,
        ]}
      >
        <Text style={styles.bookTitle} numberOfLines={2}>
          {title}
        </Text>
        <View style={styles.bookFooter}>
          <Text style={[styles.countText, { color: palette.accent }]}>
            {wordCount} {wordsLabel}
          </Text>
          {wordCount > 0 && (
            <View style={styles.masteryTrack}>
              <View
                style={[
                  styles.masteryFill,
                  {
                    width: `${masteryPct}%`,
                    backgroundColor: palette.accent,
                  },
                ]}
              />
            </View>
          )}
        </View>
      </Pressable>

      {/* Subtle Delete Folder Button */}
      {canDelete && (
        <Pressable
          onPress={() => {
            haptics.selection();
            triggerDelete();
          }}
          hitSlop={HIT_SLOP}
          accessibilityRole="button"
          accessibilityLabel={`Delete ${title}`}
          style={({ pressed }) => [
            styles.deleteChip,
            { opacity: pressed ? 0.9 : 0.68 },
          ]}
        >
          <LingoIcon name="trash" size={13} color="#FFFBF4" strokeWidth={2} />
        </Pressable>
      )}
    </View>
  );
});

export const NewBookShelfCard = React.memo(function NewBookShelfCard({
  label,
  onPress,
  style,
}: {
  label: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, typography, cardShadow } = useTheme();
  const haptics = useAppHaptics();

  return (
    <Pressable
      onPress={() => {
        haptics.selection();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.newBookCard,
        cardShadow,
        { backgroundColor: colors.surface },
        pressed && styles.pressedState,
        style,
      ]}
    >
      <View
        style={[
          styles.newBookSpine,
          { backgroundColor: colors.surfaceSubtle },
        ]}
      />
      <View style={[styles.plusCircle, { backgroundColor: colors.softAccent }]}>
        <LingoIcon name="plus" size={20} color={colors.accentText} />
      </View>
      <Text
        style={[
          typography.bodySmall,
          styles.newBookLabel,
          { color: colors.secondaryText },
        ]}
        numberOfLines={2}
      >
        {label}
      </Text>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  bookShell: {
    height: 158,
    borderTopLeftRadius: 5,
    borderBottomLeftRadius: 5,
    borderTopRightRadius: 14,
    borderBottomRightRadius: 14,
    overflow: 'hidden',
    flexDirection: 'row',
    position: 'relative',
  },
  spineBand: {
    width: 13,
    height: '100%',
  },
  coverPressable: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 16,
    justifyContent: 'space-between',
  },
  pressedState: {
    opacity: 0.86,
    transform: [{ scale: 0.98 }],
  },
  bookTitle: {
    fontFamily: FONT_FAMILIES.serif,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
    color: '#FFFBF4',
    paddingRight: 22,
  },
  bookFooter: {
    gap: 7,
  },
  countText: {
    fontSize: 12,
    fontWeight: '500',
    opacity: 0.92,
  },
  masteryTrack: {
    height: 3.5,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 251, 244, 0.22)',
    overflow: 'hidden',
  },
  masteryFill: {
    height: '100%',
    borderRadius: 2,
  },
  deleteChip: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(0, 0, 0, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  newBookCard: {
    height: 158,
    borderTopLeftRadius: 5,
    borderBottomLeftRadius: 5,
    borderTopRightRadius: 14,
    borderBottomRightRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 18,
    paddingRight: 14,
    gap: 10,
    overflow: 'hidden',
    position: 'relative',
  },
  newBookSpine: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 13,
  },
  plusCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  newBookLabel: {
    fontWeight: '600',
    textAlign: 'center',
  },
});
