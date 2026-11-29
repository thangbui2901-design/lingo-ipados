import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { LingoIcon, type IconName } from '@/components/icons';
import { useAppHaptics } from '@/hooks';
import { MOTION, useTheme } from '@/theme';

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  leftIcon?: IconName;
  rightIcon?: IconName;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

export const Button = React.memo(function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  style,
  accessibilityLabel,
  accessibilityHint,
}: ButtonProps) {
  const { colors, typography, radius, subtleShadow } = useTheme();
  const haptics = useAppHaptics();
  const pressProgress = useSharedValue(0);

  const isDisabled = disabled || loading;

  const wrapperAnimatedStyle = useAnimatedStyle(() => {
    const p = pressProgress.get();
    return {
      transform: [
        { scale: interpolate(p, [0, 1], [1, 0.965]) },
        { translateY: interpolate(p, [0, 1], [0, 1]) },
      ],
    };
  });

  const rightIconStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(pressProgress.get(), [0, 1], [0, 4]) }],
  }));

  const paletteByVariant = {
    primary: {
      bg: colors.inkButton,
      pressedBg: colors.inkButtonPressed,
      text: colors.inkButtonText,
      border: 'transparent',
    },
    accent: {
      bg: colors.accent,
      pressedBg: colors.accentPressed,
      text: '#FFFCF7',
      border: 'transparent',
    },
    secondary: {
      bg: colors.surfaceSubtle,
      pressedBg: colors.softAccent,
      text: colors.primaryText,
      border: 'transparent',
    },
    ghost: {
      bg: 'transparent',
      pressedBg: colors.surfaceSubtle,
      text: colors.primaryText,
      border: 'transparent',
    },
    danger: {
      bg: colors.error,
      pressedBg: colors.error,
      text: '#FFFCF7',
      border: 'transparent',
    },
  }[variant];

  const sizeMetrics = {
    sm: { minHeight: 38, paddingHorizontal: 14, iconSize: 16, gap: 6 },
    md: { minHeight: 46, paddingHorizontal: 20, iconSize: 18, gap: 8 },
    lg: { minHeight: 54, paddingHorizontal: 28, iconSize: 20, gap: 10 },
  }[size];

  const handlePress = () => {
    if (isDisabled || !onPress) return;
    haptics.lightImpact();
    onPress();
  };

  return (
    <Animated.View
      style={[
        styles.wrapper,
        fullWidth && styles.fullWidth,
        wrapperAnimatedStyle,
        style,
      ]}
    >
      <Pressable
        onPress={handlePress}
        disabled={isDisabled}
        onPressIn={() => {
          if (!isDisabled) {
            pressProgress.set(withSpring(1, MOTION.springSnappy));
          }
        }}
        onPressOut={() => {
          pressProgress.set(withSpring(0, MOTION.springSnappy));
        }}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled: isDisabled, busy: loading }}
        style={({ pressed }) => [
          styles.base,
          (variant === 'primary' || variant === 'accent') && subtleShadow,
          {
            minHeight: sizeMetrics.minHeight,
            paddingHorizontal: sizeMetrics.paddingHorizontal,
            borderRadius: radius.pill,
            backgroundColor: pressed
              ? paletteByVariant.pressedBg
              : paletteByVariant.bg,
            borderColor: paletteByVariant.border,
            borderWidth: variant === 'secondary' ? 1 : 0,
            opacity: isDisabled ? 0.48 : 1,
          },
          fullWidth && styles.fullWidth,
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={paletteByVariant.text} />
        ) : (
          <View style={[styles.content, { gap: sizeMetrics.gap }]}>
            {leftIcon && (
              <LingoIcon
                name={leftIcon}
                size={sizeMetrics.iconSize}
                color={paletteByVariant.text}
              />
            )}
            <Text
              style={[
                size === 'sm' ? typography.buttonSmall : typography.button,
                { color: paletteByVariant.text },
              ]}
              numberOfLines={1}
            >
              {label}
            </Text>
            {rightIcon && (
              <Animated.View style={rightIconStyle}>
                <LingoIcon
                  name={rightIcon}
                  size={sizeMetrics.iconSize}
                  color={paletteByVariant.text}
                />
              </Animated.View>
            )}
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
});

export const PrimaryButton = React.memo(function PrimaryButton(
  props: Omit<ButtonProps, 'variant'>
) {
  return <Button {...props} variant="primary" />;
});

export const SecondaryButton = React.memo(function SecondaryButton(
  props: Omit<ButtonProps, 'variant'>
) {
  return <Button {...props} variant="secondary" />;
});

const styles = StyleSheet.create({
  wrapper: {
    alignSelf: 'flex-start',
  },
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  fullWidth: {
    alignSelf: 'stretch',
    width: '100%',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
