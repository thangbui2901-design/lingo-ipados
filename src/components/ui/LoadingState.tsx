import React, { useEffect } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme';

export interface LoadingStateProps {
  label?: string;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function LoadingState({
  label = 'Loading...',
  compact = false,
  style,
}: LoadingStateProps) {
  const { colors, typography } = useTheme();

  return (
    <View
      style={[
        styles.container,
        compact && styles.compact,
        style,
      ]}
      accessibilityRole="progressbar"
      accessibilityLabel={label}
    >
      <ActivityIndicator size={compact ? 'small' : 'large'} color={colors.accent} />
      {label ? (
        <Text
          style={[
            typography.bodySmall,
            styles.label,
            { color: colors.secondaryText },
          ]}
        >
          {label}
        </Text>
      ) : null}
    </View>
  );
}

export interface SkeletonBlockProps {
  width?: number | `${number}%`;
  height?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

export function SkeletonBlock({
  width = '100%',
  height = 16,
  borderRadius = 8,
  style,
}: SkeletonBlockProps) {
  const { colors } = useTheme();
  const opacity = useSharedValue(0.45);

  useEffect(() => {
    opacity.set(
      withRepeat(
        withSequence(
          withTiming(0.85, { duration: 750 }),
          withTiming(0.45, { duration: 750 })
        ),
        -1,
        false
      )
    );
  }, [opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
  }));

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: colors.surfaceSubtle,
        },
        animatedStyle,
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  compact: {
    paddingVertical: 20,
  },
  label: {
    marginTop: 12,
  },
});
