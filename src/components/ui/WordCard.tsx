import React, { useMemo } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { LingoIcon } from '@/components/icons';
import { AnimatedHeartButton } from '@/components/motion';
import { useAppHaptics } from '@/hooks';
import { HIT_SLOP, useTheme } from '@/theme';
import type { LearningStatus } from '@/types';

export interface WordCardProps {
  wordId?: number;
  word: string;
  phonetic: string;
  partOfSpeech: string;
  meaning: string;
  status: LearningStatus;
  isFavorite?: boolean;
  selected?: boolean;
  deleteLabel?: string;
  onPress?: () => void;
  onPressWord?: (wordId: number) => void;
  onPlayAudio?: () => void;
  onPlayWord?: (word: string) => void;
  onToggleFavorite?: () => void;
  onToggleFavoriteWord?: (wordId: number) => void;
  onDelete?: () => void;
  onDeleteWord?: (wordId: number) => void;
  style?: StyleProp<ViewStyle>;
}

const DELETE_ACTION_WIDTH = 82;
const SWIPE_SPRING = { damping: 22, stiffness: 280, mass: 0.75 } as const;

export const WordCard = React.memo(function WordCard({
  wordId,
  word,
  phonetic,
  partOfSpeech,
  meaning,
  status,
  isFavorite = false,
  selected = false,
  deleteLabel = 'Delete',
  onPress,
  onPressWord,
  onPlayAudio,
  onPlayWord,
  onToggleFavorite,
  onToggleFavoriteWord,
  onDelete,
  onDeleteWord,
  style,
}: WordCardProps) {
  const { colors, typography, radius, subtleShadow, isDark } = useTheme();
  const haptics = useAppHaptics();

  const translateX = useSharedValue(0);
  const startX = useSharedValue(0);

  const canDelete = Boolean(onDelete || (onDeleteWord && wordId !== undefined));
  const canPlay = Boolean(onPlayAudio || onPlayWord);
  const canFavorite = Boolean(
    onToggleFavorite || (onToggleFavoriteWord && wordId !== undefined)
  );

  const statusDotColor = {
    new: colors.tertiaryText,
    learning: colors.accent,
    review: colors.warning,
    mastered: colors.success,
  }[status];

  const metaLine = [phonetic, partOfSpeech].filter(Boolean).join(' · ');

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(canDelete)
        .activeOffsetX([-14, 14])
        .failOffsetY([-10, 10])
        .onStart(() => {
          startX.set(translateX.get());
        })
        .onUpdate((e) => {
          const next = startX.get() + e.translationX;
          if (next > 0) {
            translateX.set(next * 0.18);
          } else if (next < -DELETE_ACTION_WIDTH - 24) {
            translateX.set(-DELETE_ACTION_WIDTH - 24);
          } else {
            translateX.set(next);
          }
        })
        .onEnd((e) => {
          const current = translateX.get();
          const shouldOpen =
            current < -DELETE_ACTION_WIDTH * 0.45 || e.velocityX < -420;
          translateX.set(
            withSpring(shouldOpen ? -DELETE_ACTION_WIDTH : 0, SWIPE_SPRING)
          );
        }),
    [canDelete, startX, translateX]
  );

  const rowAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.get() }],
  }));

  const deleteRevealStyle = useAnimatedStyle(() => {
    const progress = interpolate(
      -translateX.get(),
      [0, DELETE_ACTION_WIDTH],
      [0, 1]
    );
    const clamped = progress < 0 ? 0 : progress > 1 ? 1 : progress;
    return {
      opacity: clamped,
      transform: [{ scale: 0.88 + clamped * 0.12 }],
    };
  });

  const handleCardPress = () => {
    if (translateX.get() < -10) {
      translateX.set(withSpring(0, SWIPE_SPRING));
      return;
    }
    if (onPressWord && wordId !== undefined) {
      haptics.selection();
      onPressWord(wordId);
      return;
    }
    if (!onPress) return;
    haptics.selection();
    onPress();
  };

  const handleDeletePress = () => {
    if (!canDelete) return;
    haptics.mediumImpact();
    translateX.set(withSpring(0, SWIPE_SPRING));
    if (onDeleteWord && wordId !== undefined) {
      onDeleteWord(wordId);
    } else {
      onDelete?.();
    }
  };

  const handlePlayPress = () => {
    haptics.selection();
    if (onPlayWord) {
      onPlayWord(word);
    } else {
      onPlayAudio?.();
    }
  };

  const handleFavoritePress = () => {
    if (onToggleFavoriteWord && wordId !== undefined) {
      onToggleFavoriteWord(wordId);
    } else {
      onToggleFavorite?.();
    }
  };

  const cardBody = (
    <View
      style={[
        styles.rowCard,
        !selected && subtleShadow,
        {
          backgroundColor: selected ? colors.softAccent : colors.surface,
          borderRadius: radius.lg,
        },
      ]}
    >
      {/* Subtle Ambient Sheen (no hover/touch spotlight) */}
      <View
        style={[
          styles.ambientSheen,
          {
            backgroundColor: colors.accent,
            opacity: isDark ? 0.055 : 0.036,
          },
        ]}
      />

      <Pressable
        onPress={handleCardPress}
        accessibilityRole="button"
        accessibilityLabel={`${word}, ${partOfSpeech}, ${meaning}`}
        style={({ pressed }) => [
          styles.mainHitArea,
          { opacity: pressed ? 0.78 : 1 },
        ]}
      >
        <View style={styles.titleLine}>
          <Text
            style={[
              typography.h3,
              styles.wordText,
              { color: colors.primaryText },
            ]}
            numberOfLines={1}
          >
            {word}
          </Text>
          <View
            style={[styles.statusDot, { backgroundColor: statusDotColor }]}
          />
        </View>

        {metaLine ? (
          <Text
            style={[
              typography.phonetic,
              styles.metaText,
              { color: colors.secondaryText },
            ]}
            numberOfLines={1}
          >
            {metaLine}
          </Text>
        ) : null}

        <Text
          style={[
            typography.bodySmall,
            styles.meaningText,
            { color: colors.primaryText },
          ]}
          numberOfLines={1}
        >
          {meaning}
        </Text>
      </Pressable>

      {(canPlay || canFavorite) && (
        <View style={styles.actions}>
          {canPlay && (
            <Pressable
              onPress={handlePlayPress}
              hitSlop={HIT_SLOP}
              accessibilityRole="button"
              accessibilityLabel={`Pronounce ${word}`}
              style={({ pressed }) => [
                styles.speakerHit,
                { opacity: pressed ? 0.55 : 1 },
              ]}
            >
              <LingoIcon
                name="volume"
                size={17}
                color={selected ? colors.accentText : colors.secondaryText}
              />
            </Pressable>
          )}
          {canFavorite && (
            <AnimatedHeartButton
              active={isFavorite}
              size={18}
              onPress={handleFavoritePress}
              accessibilityLabel={
                isFavorite
                  ? `Remove ${word} from favorites`
                  : `Add ${word} to favorites`
              }
            />
          )}
        </View>
      )}
    </View>
  );

  if (!canDelete) {
    return <View style={style}>{cardBody}</View>;
  }

  return (
    <View style={[styles.swipeHost, { borderRadius: radius.lg }, style]}>
      {/* Revealed Left-Swipe Delete Action */}
      <Animated.View
        style={[
          styles.deleteBackdrop,
          {
            backgroundColor: colors.error,
            borderRadius: radius.lg,
          },
          deleteRevealStyle,
        ]}
      >
        <Pressable
          onPress={handleDeletePress}
          accessibilityRole="button"
          accessibilityLabel={`${deleteLabel} ${word}`}
          style={styles.deleteBtn}
        >
          <LingoIcon name="trash" size={18} color="#FFFCF7" />
          <Text style={styles.deleteBtnText}>{deleteLabel}</Text>
        </Pressable>
      </Animated.View>

      <GestureDetector gesture={panGesture}>
        <Animated.View style={rowAnimStyle}>{cardBody}</Animated.View>
      </GestureDetector>
    </View>
  );
});

const styles = StyleSheet.create({
  swipeHost: {
    position: 'relative',
    justifyContent: 'center',
  },
  deleteBackdrop: {
    position: 'absolute',
    top: 2,
    bottom: 2,
    right: 2,
    width: DELETE_ACTION_WIDTH - 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtn: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  deleteBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFCF7',
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 0,
    paddingLeft: 16,
    paddingRight: 8,
    paddingVertical: 13,
    gap: 8,
    overflow: 'hidden',
    position: 'relative',
  },
  ambientSheen: {
    position: 'absolute',
    top: -42,
    left: -34,
    width: 140,
    height: 110,
    borderRadius: 70,
    pointerEvents: 'none',
  },
  mainHitArea: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  wordText: {
    flexShrink: 1,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  metaText: {
    fontSize: 13,
  },
  meaningText: {
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 0,
  },
  speakerHit: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
