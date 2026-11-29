import React, { useEffect } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { useTheme } from '@/theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export interface ProgressRingProps {
  /** Value between 0 and 1 */
  progress: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
  centerLabel?: string;
  centerSublabel?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * UI-Thread ProgressRing: drives `strokeDashoffset` directly on Reanimated's
 * native UI thread with ZERO JS requestAnimationFrame setState re-renders.
 */
export const ProgressRing = React.memo(function ProgressRing({
  progress,
  size = 104,
  strokeWidth = 9,
  color,
  trackColor,
  centerLabel,
  centerSublabel,
  style,
}: ProgressRingProps) {
  const { colors, typography } = useTheme();
  const clamped = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));

  const ringRadius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * ringRadius;
  const center = size / 2;

  const animProgress = useSharedValue(clamped);

  useEffect(() => {
    animProgress.set(
      withTiming(clamped, {
        duration: 480,
        easing: Easing.out(Easing.cubic),
      })
    );
  }, [animProgress, clamped]);

  const animatedCircleProps = useAnimatedProps(() => {
    'worklet';
    return {
      strokeDashoffset: circumference * (1 - animProgress.get()),
    };
  }, [circumference]);

  const staticDashOffset = circumference * (1 - clamped);

  return (
    <View
      style={[styles.container, { width: size, height: size }, style]}
      accessibilityRole="progressbar"
      accessibilityValue={{
        min: 0,
        max: 100,
        now: Math.round(clamped * 100),
      }}
    >
      <View style={styles.svgRotate}>
        <Svg width={size} height={size}>
          <Circle
            cx={center}
            cy={center}
            r={ringRadius}
            stroke={trackColor ?? colors.surfaceSubtle}
            strokeWidth={strokeWidth}
            fill="none"
          />
          {Platform.OS === 'web' ? (
            <Circle
              cx={center}
              cy={center}
              r={ringRadius}
              stroke={color ?? colors.accent}
              strokeWidth={strokeWidth}
              strokeDasharray={`${circumference} ${circumference}`}
              strokeDashoffset={staticDashOffset}
              strokeLinecap="round"
              fill="none"
            />
          ) : (
            <AnimatedCircle
              cx={center}
              cy={center}
              r={ringRadius}
              stroke={color ?? colors.accent}
              strokeWidth={strokeWidth}
              strokeDasharray={`${circumference} ${circumference}`}
              animatedProps={animatedCircleProps}
              strokeLinecap="round"
              fill="none"
            />
          )}
        </Svg>
      </View>

      {(centerLabel || centerSublabel) && (
        <View style={styles.centerContent}>
          {centerLabel && (
            <Text
              style={[
                size >= 96 ? typography.h2 : typography.h3,
                { color: colors.primaryText },
              ]}
              numberOfLines={1}
            >
              {centerLabel}
            </Text>
          )}
          {centerSublabel && (
            <Text
              style={[typography.caption, { color: colors.secondaryText }]}
              numberOfLines={1}
            >
              {centerSublabel}
            </Text>
          )}
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  svgRotate: {
    transform: [{ rotate: '-90deg' }],
  },
  centerContent: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
});
