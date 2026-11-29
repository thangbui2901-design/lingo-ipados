import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme';

export interface ProgressBarProps {
  /** Value between 0 and 1 */
  progress: number;
  height?: number;
  color?: string;
  trackColor?: string;
  label?: string;
  valueLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * GPU-accelerated ProgressBar using `translateX` inside a clipped track —
 * eliminates per-frame Yoga `width` layout recalculations while keeping the
 * exact same smooth fill animation.
 */
export const ProgressBar = React.memo(function ProgressBar({
  progress,
  height = 8,
  color,
  trackColor,
  label,
  valueLabel,
  style,
}: ProgressBarProps) {
  const { colors, typography, radius } = useTheme();
  const clamped = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const [trackWidth, setTrackWidth] = useState(0);
  const animatedProgress = useSharedValue(clamped);

  useEffect(() => {
    animatedProgress.set(
      withTiming(clamped, {
        duration: 380,
        easing: Easing.out(Easing.cubic),
      })
    );
  }, [animatedProgress, clamped]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    if (w > 0 && w !== trackWidth) {
      setTrackWidth(w);
    }
  };

  const fillStyle = useAnimatedStyle(() => {
    const p = animatedProgress.get();
    return {
      transform: [{ translateX: -trackWidth * (1 - p) }],
      opacity: p <= 0.001 ? 0 : 1,
    };
  }, [trackWidth]);

  return (
    <View
      style={style}
      accessibilityRole="progressbar"
      accessibilityValue={{
        min: 0,
        max: 100,
        now: Math.round(clamped * 100),
      }}
    >
      {(label || valueLabel) && (
        <View style={styles.headerRow}>
          {label ? (
            <Text style={[typography.caption, { color: colors.secondaryText }]}>
              {label}
            </Text>
          ) : (
            <View />
          )}
          {valueLabel && (
            <Text style={[typography.caption, { color: colors.primaryText }]}>
              {valueLabel}
            </Text>
          )}
        </View>
      )}
      <View
        onLayout={handleLayout}
        style={[
          styles.track,
          {
            height,
            borderRadius: radius.pill,
            backgroundColor: trackColor ?? colors.surfaceSubtle,
          },
        ]}
      >
        {trackWidth > 0 && (
          <Animated.View
            style={[
              styles.fill,
              {
                width: trackWidth,
                height,
                borderRadius: radius.pill,
                backgroundColor: color ?? colors.accent,
              },
              fillStyle,
            ]}
          />
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  track: {
    width: '100%',
    overflow: 'hidden',
  },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
});
