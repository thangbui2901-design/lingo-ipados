import React from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useAppHaptics } from '@/hooks';
import { useTheme } from '@/theme';

export type CardVariant = 'default' | 'subtle' | 'accentSoft' | 'outlined';

export interface CardProps {
  children: React.ReactNode;
  variant?: CardVariant;
  padded?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/**
 * Lightweight, borderless Editorial Card with subtle soft ambient sheen and
 * diffused elevation shadow — zero SVG gradients or idle worklets for 120fps scrolling.
 */
export const Card = React.memo(function Card({
  children,
  variant = 'default',
  padded = true,
  onPress,
  style,
  accessibilityLabel,
}: CardProps) {
  const { colors, radius, spacing, cardShadow, isDark } = useTheme();
  const haptics = useAppHaptics();

  const variantStyle: ViewStyle = {
    default: {
      backgroundColor: colors.surface,
      ...cardShadow,
    },
    subtle: {
      backgroundColor: colors.surfaceSubtle,
    },
    accentSoft: {
      backgroundColor: colors.softAccent,
      ...cardShadow,
    },
    outlined: {
      backgroundColor: colors.surface,
      ...cardShadow,
    },
  }[variant];

  const baseStyle: ViewStyle = {
    borderRadius: radius.lg,
    borderWidth: 0,
    padding: padded ? spacing.lg : 0,
    ...variantStyle,
  };

  const ambientSheen = (
    <View
      style={[
        styles.ambientSheen,
        {
          backgroundColor: colors.accent,
          opacity: isDark ? 0.065 : 0.042,
        },
      ]}
    />
  );

  if (onPress) {
    return (
      <Pressable
        onPress={() => {
          haptics.selection();
          onPress();
        }}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={({ pressed }) => [
          styles.base,
          baseStyle,
          pressed && styles.pressed,
          style,
        ]}
      >
        {ambientSheen}
        {children}
      </Pressable>
    );
  }

  return (
    <View style={[styles.base, baseStyle, style]}>
      {ambientSheen}
      {children}
    </View>
  );
});

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
    position: 'relative',
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.988 }],
  },
  ambientSheen: {
    position: 'absolute',
    top: -48,
    left: -40,
    width: 170,
    height: 120,
    borderRadius: 85,
    pointerEvents: 'none',
  },
});
