import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { LingoIcon, type IconName } from '@/components/icons';
import { useAppHaptics } from '@/hooks';
import { HIT_SLOP, useTheme } from '@/theme';

export type IconButtonVariant = 'surface' | 'subtle' | 'ink' | 'accent' | 'ghost';
export type IconButtonSize = 'sm' | 'md' | 'lg';

export interface IconButtonProps {
  icon: IconName;
  onPress?: () => void;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  disabled?: boolean;
  loading?: boolean;
  iconColor?: string;
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
}

export const IconButton = React.memo(function IconButton({
  icon,
  onPress,
  variant = 'surface',
  size = 'md',
  disabled = false,
  loading = false,
  iconColor,
  accessibilityLabel,
  style,
}: IconButtonProps) {
  const { colors, subtleShadow } = useTheme();
  const haptics = useAppHaptics();

  const isDisabled = disabled || loading;

  const dimensions = {
    sm: { box: 36, icon: 17 },
    md: { box: 44, icon: 20 },
    lg: { box: 52, icon: 22 },
  }[size];

  const palette = {
    surface: {
      bg: colors.surface,
      pressed: colors.surfaceSubtle,
      fg: colors.primaryText,
    },
    subtle: {
      bg: colors.surfaceSubtle,
      pressed: colors.softAccent,
      fg: colors.primaryText,
    },
    ink: {
      bg: colors.inkButton,
      pressed: colors.inkButtonPressed,
      fg: colors.inkButtonText,
    },
    accent: {
      bg: colors.accent,
      pressed: colors.accentPressed,
      fg: '#FFFCF7',
    },
    ghost: {
      bg: 'transparent',
      pressed: colors.surfaceSubtle,
      fg: colors.secondaryText,
    },
  }[variant];

  const fgColor = iconColor ?? palette.fg;

  return (
    <Pressable
      onPress={() => {
        if (isDisabled || !onPress) return;
        haptics.selection();
        onPress();
      }}
      disabled={isDisabled}
      hitSlop={HIT_SLOP}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.button,
        variant === 'surface' && subtleShadow,
        {
          width: dimensions.box,
          height: dimensions.box,
          borderRadius: dimensions.box / 2,
          backgroundColor: pressed ? palette.pressed : palette.bg,
          borderWidth: 0,
          opacity: isDisabled ? 0.45 : 1,
        },
        pressed && !isDisabled && styles.pressedScale,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={fgColor} />
      ) : (
        <LingoIcon name={icon} size={dimensions.icon} color={fgColor} />
      )}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressedScale: {
    transform: [{ scale: 0.92 }],
  },
});
