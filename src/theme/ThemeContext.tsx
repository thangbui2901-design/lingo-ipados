import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { StyleSheet, useColorScheme, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import type { ResolvedThemeMode, TextSizePreset, ThemeMode } from '@/types';
import { PALETTES, type ColorPalette } from './palette';
import { createCardShadow, createSubtleShadow, RADIUS, SPACING } from './tokens';
import { createTypography, type TypographyScale } from './typography';

export interface ThemeChangeOptions {
  animate?: boolean;
}

export interface ThemeContextValue {
  mode: ThemeMode;
  resolvedMode: ResolvedThemeMode;
  isDark: boolean;
  textSize: TextSizePreset;
  colors: ColorPalette;
  typography: TypographyScale;
  spacing: typeof SPACING;
  radius: typeof RADIUS;
  cardShadow: ReturnType<typeof createCardShadow>;
  subtleShadow: ReturnType<typeof createSubtleShadow>;
  setThemeMode: (mode: ThemeMode, options?: ThemeChangeOptions) => void;
  setTextSize: (size: TextSizePreset) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export interface ThemeProviderProps {
  initialMode?: ThemeMode;
  initialTextSize?: TextSizePreset;
  children: React.ReactNode;
}

/**
 * Unhurried, silky Editorial Daylight Crossfade (~880ms total):
 * Swells gently into the incoming theme veil with a luminous rotating Sun/Moon
 * emblem & soft halo ring, flips the palette cleanly at peak coverage (360ms),
 * and dissolves smoothly to reveal the new palette.
 */
function ThemeCrossfadeOverlay({
  targetMode,
  onDone,
}: {
  targetMode: ResolvedThemeMode;
  onDone: () => void;
}) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(0);
    progress.set(
      withTiming(1, {
        duration: 880,
        easing: Easing.bezier(0.22, 0.85, 0.36, 1),
      })
    );
    const timer = setTimeout(onDone, 900);
    return () => clearTimeout(timer);
  }, [onDone, progress]);

  const isTargetDark = targetMode === 'dark';
  const veilBg = isTargetDark
    ? PALETTES.dark.background
    : PALETTES.light.background;
  const badgeBg = isTargetDark ? '#2B2622' : '#FFFCF7';
  const ringColor = isTargetDark
    ? 'rgba(236, 154, 94, 0.25)'
    : 'rgba(232, 139, 72, 0.24)';
  const iconColor = isTargetDark ? '#EC9A5E' : '#E88B48';

  const veilStyle = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      opacity: interpolate(p, [0, 0.36, 0.56, 1], [0, 0.96, 0.9, 0]),
    };
  });

  const haloStyle = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      opacity: interpolate(p, [0, 0.3, 0.65, 1], [0, 0.85, 0.45, 0]),
      transform: [{ scale: interpolate(p, [0, 1], [0.55, 1.95]) }],
    };
  });

  const emblemStyle = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      opacity: interpolate(p, [0, 0.22, 0.64, 1], [0, 1, 1, 0]),
      transform: [
        { scale: interpolate(p, [0, 0.42, 1], [0.64, 1.06, 1.14]) },
        { rotate: `${interpolate(p, [0, 1], [-36, 18])}deg` },
      ],
    };
  });

  return (
    <View style={[styles.veilHost, { pointerEvents: 'none' }]}>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: veilBg },
          veilStyle,
        ]}
      />
      <Animated.View
        style={[
          styles.haloRing,
          { backgroundColor: ringColor },
          haloStyle,
        ]}
      />
      <Animated.View
        style={[
          styles.emblemBadge,
          { backgroundColor: badgeBg },
          emblemStyle,
        ]}
      >
        {isTargetDark ? (
          <Svg width={30} height={30} viewBox="0 0 24 24">
            <Path
              d="M19.8 14.6A8 8 0 1 1 9.4 4.2a6.4 6.4 0 0 0 10.4 10.4z"
              stroke={iconColor}
              strokeWidth={1.9}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill={iconColor}
              fillOpacity={0.18}
            />
          </Svg>
        ) : (
          <Svg width={30} height={30} viewBox="0 0 24 24">
            <Circle
              cx="12"
              cy="12"
              r="4.2"
              stroke={iconColor}
              strokeWidth={1.9}
              fill={iconColor}
              fillOpacity={0.2}
            />
            <Line x1="12" y1="2.5" x2="12" y2="5" stroke={iconColor} strokeWidth={1.9} strokeLinecap="round" />
            <Line x1="12" y1="19" x2="12" y2="21.5" stroke={iconColor} strokeWidth={1.9} strokeLinecap="round" />
            <Line x1="2.5" y1="12" x2="5" y2="12" stroke={iconColor} strokeWidth={1.9} strokeLinecap="round" />
            <Line x1="19" y1="12" x2="21.5" y2="12" stroke={iconColor} strokeWidth={1.9} strokeLinecap="round" />
            <Line x1="5.3" y1="5.3" x2="7.1" y2="7.1" stroke={iconColor} strokeWidth={1.9} strokeLinecap="round" />
            <Line x1="16.9" y1="16.9" x2="18.7" y2="18.7" stroke={iconColor} strokeWidth={1.9} strokeLinecap="round" />
            <Line x1="16.9" y1="7.1" x2="18.7" y2="5.3" stroke={iconColor} strokeWidth={1.9} strokeLinecap="round" />
            <Line x1="5.3" y1="18.7" x2="7.1" y2="16.9" stroke={iconColor} strokeWidth={1.9} strokeLinecap="round" />
          </Svg>
        )}
      </Animated.View>
    </View>
  );
}

export function ThemeProvider({
  initialMode = 'light',
  initialTextSize = 'medium',
  children,
}: ThemeProviderProps) {
  const systemColorScheme = useColorScheme();
  const [mode, setMode] = useState<ThemeMode>(initialMode);
  const [textSize, setTextSize] = useState<TextSizePreset>(initialTextSize);
  const [transition, setTransition] = useState<{
    id: number;
    targetMode: ResolvedThemeMode;
  } | null>(null);
  const flipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resolveForMode = useCallback(
    (m: ThemeMode): ResolvedThemeMode => {
      if (m === 'system') {
        return systemColorScheme === 'dark' ? 'dark' : 'light';
      }
      return m;
    },
    [systemColorScheme]
  );

  const resolvedMode: ResolvedThemeMode = useMemo(
    () => resolveForMode(mode),
    [mode, resolveForMode]
  );

  useEffect(() => {
    return () => {
      if (flipTimerRef.current) clearTimeout(flipTimerRef.current);
    };
  }, []);

  const setThemeMode = useCallback(
    (nextMode: ThemeMode, options?: ThemeChangeOptions) => {
      const nextResolved = resolveForMode(nextMode);
      if (options?.animate && nextResolved !== resolvedMode) {
        if (flipTimerRef.current) clearTimeout(flipTimerRef.current);
        setTransition({ id: Date.now(), targetMode: nextResolved });
        flipTimerRef.current = setTimeout(() => {
          setMode(nextMode);
        }, 360);
      } else {
        setMode(nextMode);
      }
    },
    [resolveForMode, resolvedMode]
  );

  const handleTransitionDone = useCallback(() => {
    setTransition(null);
  }, []);

  const value = useMemo<ThemeContextValue>(() => {
    const isDark = resolvedMode === 'dark';
    const colors = PALETTES[resolvedMode];
    return {
      mode,
      resolvedMode,
      isDark,
      textSize,
      colors,
      typography: createTypography(textSize),
      spacing: SPACING,
      radius: RADIUS,
      cardShadow: createCardShadow(colors.shadow, isDark),
      subtleShadow: createSubtleShadow(colors.shadow, isDark),
      setThemeMode,
      setTextSize,
    };
  }, [mode, resolvedMode, setThemeMode, textSize]);

  return (
    <ThemeContext.Provider value={value}>
      <View style={styles.root}>
        {children}
        {transition && (
          <ThemeCrossfadeOverlay
            key={transition.id}
            targetMode={transition.targetMode}
            onDone={handleTransitionDone}
          />
        )}
      </View>
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  veilHost: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  haloRing: {
    position: 'absolute',
    width: 110,
    height: 110,
    borderRadius: 55,
  },
  emblemBadge: {
    width: 74,
    height: 74,
    borderRadius: 37,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
