import React, { useEffect, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { LingoIcon } from '@/components/icons';
import { useAppHaptics } from '@/hooks';
import { HIT_SLOP, useTheme } from '@/theme';
import { MOTION } from '@/theme/motion';

/* -------------------------------------------------------------------------- */
/* 1. Editorial Staggered Reveal (Fade + Gentle Rise + Micro Scale)           */
/* -------------------------------------------------------------------------- */

export interface EditorialRevealProps {
  children: React.ReactNode;
  delay?: number;
  index?: number;
  distance?: number;
  style?: StyleProp<ViewStyle>;
}

export function EditorialReveal({
  children,
  delay,
  index = 0,
  distance = 8,
  style,
}: EditorialRevealProps) {
  const effectiveDelay = delay ?? Math.min(index * MOTION.staggerStep, 110);
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(
      withDelay(
        effectiveDelay,
        withTiming(1, {
          duration: MOTION.durationNormal,
          easing: MOTION.easingEditorial,
        })
      )
    );
  }, [effectiveDelay, progress]);

  const animatedStyle = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      opacity: p,
      transform: [{ translateY: interpolate(p, [0, 1], [distance, 0]) }],
    };
  });

  return <Animated.View style={[animatedStyle, style]}>{children}</Animated.View>;
}

/* -------------------------------------------------------------------------- */
/* 2. Screen Transition Wrapper (Smooth cross-fade & subtle editorial rise)   */
/* -------------------------------------------------------------------------- */

export interface ScreenTransitionProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function ScreenTransition({ children, style }: ScreenTransitionProps) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(
      withTiming(1, {
        duration: 340,
        easing: MOTION.easingEditorial,
      })
    );
  }, [progress]);

  const animatedStyle = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      opacity: p,
      transform: [{ translateY: interpolate(p, [0, 1], [8, 0]) }],
    };
  });

  return (
    <Animated.View style={[styles.flex1, animatedStyle, style]}>
      {children}
    </Animated.View>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Animated Favorite Heart Button with Terracotta Spark Burst              */
/* -------------------------------------------------------------------------- */

export interface AnimatedHeartButtonProps {
  active: boolean;
  onPress: () => void;
  size?: number;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

const SPARK_ANGLES = [0, 60, 120, 180, 240, 300];

export function AnimatedHeartButton({
  active,
  onPress,
  size = 20,
  accessibilityLabel = 'Toggle favorite',
  style,
}: AnimatedHeartButtonProps) {
  const { colors } = useTheme();
  const haptics = useAppHaptics();
  const [burstKey, setBurstKey] = useState(0);

  const handlePress = () => {
    const nextActive = !active;
    if (nextActive) {
      haptics.mediumImpact();
      setBurstKey((k) => k + 1);
    } else {
      haptics.selection();
    }
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      hitSlop={HIT_SLOP}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.heartHitbox,
        { transform: [{ scale: pressed ? 0.86 : 1 }] },
        style,
      ]}
    >
      {burstKey > 0 && (
        <HeartBurstEffect
          key={burstKey}
          color={colors.accent}
          onFinish={() => setBurstKey(0)}
        />
      )}
      <LingoIcon
        name={active ? 'heartFilled' : 'heart'}
        size={size}
        color={active ? colors.accent : colors.secondaryText}
      />
    </Pressable>
  );
}

function HeartBurstEffect({
  color,
  onFinish,
}: {
  color: string;
  onFinish: () => void;
}) {
  const burst = useSharedValue(0);

  useEffect(() => {
    burst.set(
      withTiming(1, { duration: 440, easing: MOTION.easingEditorial })
    );
    const timer = setTimeout(onFinish, 480);
    return () => clearTimeout(timer);
  }, [burst, onFinish]);

  const ringStyle = useAnimatedStyle(() => {
    const b = burst.get();
    return {
      opacity: interpolate(b, [0, 0.2, 1], [0, 0.75, 0]),
      transform: [{ scale: interpolate(b, [0, 1], [0.4, 1.85]) }],
    };
  });

  return (
    <>
      <Animated.View
        style={[
          styles.burstRing,
          { borderColor: color, pointerEvents: 'none' },
          ringStyle,
        ]}
      />
      {SPARK_ANGLES.map((angle) => (
        <SparkDot key={angle} angleDeg={angle} burst={burst} color={color} />
      ))}
    </>
  );
}

function SparkDot({
  angleDeg,
  burst,
  color,
}: {
  angleDeg: number;
  burst: ReturnType<typeof useSharedValue<number>>;
  color: string;
}) {
  const rad = (angleDeg * Math.PI) / 180;
  const dx = Math.cos(rad) * 18;
  const dy = Math.sin(rad) * 18;

  const dotStyle = useAnimatedStyle(() => {
    const b = burst.get();
    return {
      opacity: interpolate(b, [0, 0.25, 0.85, 1], [0, 1, 0.5, 0]),
      transform: [
        { translateX: interpolate(b, [0, 1], [0, dx]) },
        { translateY: interpolate(b, [0, 1], [0, dy]) },
        { scale: interpolate(b, [0, 0.3, 1], [0.2, 1, 0.2]) },
      ],
    };
  });

  return (
    <Animated.View
      style={[styles.sparkDot, { backgroundColor: color, pointerEvents: 'none' }, dotStyle]}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Animated Audio Sound-Wave Equalizer Bars                                */
/* -------------------------------------------------------------------------- */

export interface AudioWaveformBarsProps {
  active: boolean;
  barCount?: number;
  maxHeight?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}

const WAVE_WEIGHTS = [0.45, 0.85, 0.65, 1.0, 0.55, 0.9, 0.7, 0.5, 0.95, 0.6, 0.8, 0.4];

export function AudioWaveformBars({
  active,
  barCount = 12,
  maxHeight = 26,
  color,
  style,
}: AudioWaveformBarsProps) {
  const { colors } = useTheme();
  const barColor = color ?? colors.accent;

  return (
    <View style={[styles.waveContainer, { height: maxHeight }, style]}>
      {Array.from({ length: barCount }).map((_, idx) => (
        <WaveBar
          key={idx}
          active={active}
          index={idx}
          maxHeight={maxHeight}
          weight={WAVE_WEIGHTS[idx % WAVE_WEIGHTS.length]}
          color={barColor}
        />
      ))}
    </View>
  );
}

function WaveBar({
  active,
  index,
  maxHeight,
  weight,
  color,
}: {
  active: boolean;
  index: number;
  maxHeight: number;
  weight: number;
  color: string;
}) {
  const level = useSharedValue(0.22);

  useEffect(() => {
    if (active) {
      const duration = 260 + (index % 4) * 95;
      level.set(
        withDelay(
          (index % 5) * 65,
          withRepeat(
            withSequence(
              withTiming(weight, { duration, easing: MOTION.easingEditorial }),
              withTiming(0.24, { duration: duration + 40, easing: MOTION.easingEditorial })
            ),
            -1,
            true
          )
        )
      );
    } else {
      level.set(withTiming(0.22 + (weight * 0.2), { duration: 240 }));
    }
  }, [active, index, level, weight]);

  const barStyle = useAnimatedStyle(() => ({
    height: Math.max(4, level.get() * maxHeight),
    opacity: active ? 0.95 : 0.45,
  }));

  return (
    <Animated.View
      style={[
        styles.waveBar,
        { backgroundColor: color },
        barStyle,
      ]}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Editorial Segmented Control with Spring Sliding Pill                    */
/* -------------------------------------------------------------------------- */

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedControlProps<T extends string> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  style,
}: SegmentedControlProps<T>) {
  const { colors, typography, radius, subtleShadow } = useTheme();
  const haptics = useAppHaptics();
  const [containerWidth, setContainerWidth] = useState(0);

  const selectedIndex = Math.max(
    0,
    options.findIndex((opt) => opt.value === value)
  );
  const itemWidth =
    containerWidth > 8 ? (containerWidth - 8) / options.length : 0;

  const translateX = useSharedValue(0);

  useEffect(() => {
    if (itemWidth > 0) {
      translateX.set(withSpring(selectedIndex * itemWidth, MOTION.springSnappy));
    }
  }, [itemWidth, selectedIndex, translateX]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.get() }],
  }));

  const handleLayout = (event: LayoutChangeEvent) => {
    setContainerWidth(event.nativeEvent.layout.width);
  };

  return (
    <View
      onLayout={handleLayout}
      style={[
        styles.segmentedTrack,
        {
          backgroundColor: colors.surfaceSubtle,
          borderRadius: radius.pill,
          borderColor: colors.border,
        },
        style,
      ]}
      accessibilityRole="tablist"
    >
      {itemWidth > 0 && (
        <Animated.View
          style={[
            styles.segmentedThumb,
            subtleShadow,
            {
              width: itemWidth,
              backgroundColor: colors.surface,
              borderRadius: radius.pill,
              borderColor: colors.border,
              pointerEvents: 'none',
            },
            indicatorStyle,
          ]}
        />
      )}

      {options.map((option) => {
        const isSelected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => {
              if (isSelected) return;
              haptics.selection();
              onChange(option.value);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            style={styles.segmentedItem}
          >
            <Text
              style={[
                typography.buttonSmall,
                {
                  color: isSelected ? colors.primaryText : colors.secondaryText,
                  fontWeight: isSelected ? '700' : '500',
                },
              ]}
              numberOfLines={1}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. Custom Editorial Terracotta Toggle Switch                               */
/* -------------------------------------------------------------------------- */

export interface EditorialSwitchProps {
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  accessibilityLabel: string;
}

export function EditorialSwitch({
  value,
  onValueChange,
  disabled = false,
  accessibilityLabel,
}: EditorialSwitchProps) {
  const { colors, subtleShadow } = useTheme();
  const haptics = useAppHaptics();
  const progress = useSharedValue(value ? 1 : 0);

  useEffect(() => {
    progress.set(withSpring(value ? 1 : 0, MOTION.springSnappy));
  }, [progress, value]);

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(progress.get(), [0, 1], [2, 22]) }],
  }));

  return (
    <Pressable
      onPress={() => {
        if (disabled) return;
        haptics.selection();
        onValueChange(!value);
      }}
      disabled={disabled}
      hitSlop={HIT_SLOP}
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.switchTrack,
        {
          backgroundColor: value ? colors.accent : colors.divider,
          opacity: disabled ? 0.5 : 1,
        },
      ]}
    >
      <Animated.View
        style={[
          styles.switchThumb,
          subtleShadow,
          { backgroundColor: '#FFFCF7' },
          thumbStyle,
        ]}
      />
    </Pressable>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. 3D Perspective Flashcard Flip Component                                 */
/* -------------------------------------------------------------------------- */

export interface FlipFlashcardProps {
  flipped: boolean;
  onToggleFlip: () => void;
  front: React.ReactNode;
  back: React.ReactNode;
  minHeight?: number;
  style?: StyleProp<ViewStyle>;
}

export function FlipFlashcard({
  flipped,
  onToggleFlip,
  front,
  back,
  minHeight = 290,
  style,
}: FlipFlashcardProps) {
  const haptics = useAppHaptics();
  const rotation = useSharedValue(flipped ? 180 : 0);

  useEffect(() => {
    rotation.set(
      withSpring(flipped ? 180 : 0, {
        damping: 18,
        stiffness: 170,
        mass: 0.9,
      })
    );
  }, [flipped, rotation]);

  const frontStyle = useAnimatedStyle(() => {
    const r = rotation.get();
    return {
      opacity: interpolate(r, [0, 88, 92, 180], [1, 1, 0, 0]),
      transform: [
        { perspective: 1200 },
        { rotateY: `${r}deg` },
        { scale: interpolate(r, [0, 90, 180], [1, 0.95, 1]) },
      ],
    };
  });

  const backStyle = useAnimatedStyle(() => {
    const r = rotation.get();
    return {
      opacity: interpolate(r, [0, 88, 92, 180], [0, 0, 1, 1]),
      transform: [
        { perspective: 1200 },
        { rotateY: `${r - 180}deg` },
        { scale: interpolate(r, [0, 90, 180], [1, 0.95, 1]) },
      ],
    };
  });

  return (
    <Pressable
      onPress={() => {
        haptics.lightImpact();
        onToggleFlip();
      }}
      accessibilityRole="button"
      accessibilityLabel={flipped ? 'Show front of flashcard' : 'Flip flashcard to see meaning'}
      style={[styles.flipWrapper, { minHeight }, style]}
    >
      <Animated.View
        style={[
          styles.flipFace,
          { pointerEvents: flipped ? 'none' : 'auto' },
          frontStyle,
        ]}
      >
        {front}
      </Animated.View>
      <Animated.View
        style={[
          styles.flipFace,
          styles.flipFaceBack,
          { pointerEvents: flipped ? 'auto' : 'none' },
          backStyle,
        ]}
      >
        {back}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex1: {
    flex: 1,
  },
  heartHitbox: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  burstRing: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  sparkDot: {
    position: 'absolute',
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  waveContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3.5,
  },
  waveBar: {
    width: 3,
    borderRadius: 2,
  },
  segmentedTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
    borderWidth: 0,
    position: 'relative',
  },
  segmentedThumb: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderWidth: 0,
  },
  segmentedItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    zIndex: 1,
  },
  switchTrack: {
    width: 48,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
  },
  switchThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  flipWrapper: {
    position: 'relative',
    width: '100%',
  },
  flipFace: {
    width: '100%',
    height: '100%',
    backfaceVisibility: 'hidden',
  },
  flipFaceBack: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
});
