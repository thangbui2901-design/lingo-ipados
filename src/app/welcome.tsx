import { useRouter } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { LingoLogo } from '@/components/icons';
import { useStudyState } from '@/context';
import { useAppHaptics, useResponsiveLayout } from '@/hooks';
import { useI18n } from '@/i18n';
import { FONT_FAMILIES, useTheme } from '@/theme';

function FloatingWordBubble({
  label,
  delay,
  offsetX,
  offsetY,
  accent,
}: {
  label: string;
  delay: number;
  offsetX: number;
  offsetY: number;
  accent?: boolean;
}) {
  const { colors, radius, subtleShadow } = useTheme();
  const bob = useSharedValue(0);
  const intro = useSharedValue(0);

  useEffect(() => {
    intro.set(
      withDelay(
        delay,
        withSpring(1, { damping: 12, stiffness: 220, mass: 0.72 })
      )
    );
    bob.set(
      withDelay(
        delay,
        withRepeat(
          withSequence(
            withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.sin) }),
            withTiming(0, { duration: 1100, easing: Easing.inOut(Easing.sin) })
          ),
          -1,
          false
        )
      )
    );
  }, [bob, delay, intro]);

  const animStyle = useAnimatedStyle(() => {
    const p = intro.get();
    const b = bob.get();
    return {
      opacity: p,
      transform: [
        { translateX: offsetX },
        { translateY: offsetY + interpolate(b, [0, 1], [-6, 6]) },
        { scale: interpolate(p, [0, 1], [0.35, 1]) },
        { rotate: `${interpolate(b, [0, 1], [-4, 4])}deg` },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        styles.wordBubble,
        subtleShadow,
        {
          backgroundColor: accent ? colors.softAccent : colors.surface,
          borderRadius: radius.pill,
        },
        animStyle,
      ]}
    >
      <Text
        style={[
          styles.bubbleText,
          { color: accent ? colors.accentText : colors.primaryText },
        ]}
      >
        {label}
      </Text>
    </Animated.View>
  );
}

/**
 * Playful cartoon-editorial Lingo book mascot with lively squash-and-stretch
 * bounce, animated terracotta rays, and orbiting word pills.
 */
function AnimatedCartoonMascot() {
  const { colors, isDark } = useTheme();
  const bounce = useSharedValue(0);
  const rays = useSharedValue(0);
  const halo = useSharedValue(0);

  useEffect(() => {
    bounce.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: 640, easing: Easing.inOut(Easing.quad) }),
          withTiming(0, { duration: 640, easing: Easing.inOut(Easing.quad) })
        ),
        -1,
        false
      )
    );
    rays.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: 520, easing: Easing.out(Easing.back(1.6)) }),
          withTiming(0, { duration: 520, easing: Easing.inOut(Easing.quad) })
        ),
        -1,
        false
      )
    );
    halo.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1200, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        false
      )
    );
  }, [bounce, halo, rays]);

  const bookStyle = useAnimatedStyle(() => {
    const b = bounce.get();
    return {
      transform: [
        { translateY: interpolate(b, [0, 1], [7, -13]) },
        { scaleX: interpolate(b, [0, 0.5, 1], [1.05, 0.96, 1.02]) },
        { scaleY: interpolate(b, [0, 0.5, 1], [0.94, 1.06, 0.98]) },
        { rotate: `${interpolate(b, [0, 1], [-3.5, 3.5])}deg` },
      ],
    };
  });

  const rayStyle = useAnimatedStyle(() => {
    const r = rays.get();
    return {
      opacity: interpolate(r, [0, 1], [0.65, 1]),
      transform: [
        { scale: interpolate(r, [0, 1], [0.84, 1.18]) },
        { translateY: interpolate(r, [0, 1], [4, -4]) },
      ],
    };
  });

  const haloStyle = useAnimatedStyle(() => {
    const h = halo.get();
    return {
      opacity: interpolate(h, [0, 1], [0.22, 0.44]),
      transform: [{ scale: interpolate(h, [0, 1], [0.9, 1.14]) }],
    };
  });

  const leftPageFill = isDark ? '#F5F0E8' : '#191714';
  const leftStripe = isDark ? '#23201D' : '#FFFCF7';

  return (
    <View style={styles.mascotStage}>
      <Animated.View
        style={[
          styles.auraRingOuter,
          { backgroundColor: colors.softAccent },
          haloStyle,
        ]}
      />
      <View
        style={[
          styles.auraRingInner,
          { backgroundColor: colors.surface },
        ]}
      />

      <FloatingWordBubble label="serenity" delay={90} offsetX={-100} offsetY={-68} accent />
      <FloatingWordBubble label="bloom" delay={170} offsetX={102} offsetY={-56} />
      <FloatingWordBubble label="clarity" delay={250} offsetX={-92} offsetY={70} />
      <FloatingWordBubble label="spark" delay={330} offsetX={96} offsetY={66} accent />

      <Animated.View style={[styles.bookCharacter, bookStyle]}>
        <Animated.View style={[styles.raysWrap, rayStyle]}>
          <Svg width={44} height={44} viewBox="0 0 44 44">
            <Line x1="12" y1="34" x2="18" y2="10" stroke="#E88B48" strokeWidth={5.2} strokeLinecap="round" />
            <Line x1="20" y1="36" x2="34" y2="18" stroke="#E88B48" strokeWidth={5} strokeLinecap="round" />
            <Line x1="24" y1="39" x2="38" y2="33" stroke="#E88B48" strokeWidth={4.5} strokeLinecap="round" />
          </Svg>
        </Animated.View>

        <Svg width={132} height={96} viewBox="0 0 132 96">
          <Path
            d="M16 26 C32 22, 52 30, 64 44 L64 82 C50 68, 30 62, 12 66 Z"
            fill={leftPageFill}
          />
          <Path
            d="M22 52 C35 50, 48 55, 58 64"
            stroke={leftStripe}
            strokeWidth={3.2}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M116 26 C100 22, 80 30, 68 44 L68 82 C82 68, 102 62, 120 66 Z"
            fill="#E88B48"
          />
          <Circle cx="41" cy="43" r="3" fill={leftStripe} />
          <Circle cx="91" cy="43" r="3" fill="#FFFCF7" />
          <Path
            d="M84 52 Q91 58 98 52"
            stroke="#FFFCF7"
            strokeWidth={2.6}
            strokeLinecap="round"
            fill="none"
          />
        </Svg>
      </Animated.View>
    </View>
  );
}

/**
 * Automatic Animated Splash Welcome Screen:
 * Plays the playful cartoon book bounce on launch, then automatically launches
 * a depth Warp Zoom straight into Home where the cards jump into place.
 */
export default function WelcomeScreen() {
  const router = useRouter();
  const { colors, typography } = useTheme();
  const { isReady, settings, updateSettings, triggerWarpEntrance } = useStudyState();
  const { isTablet } = useResponsiveLayout();
  const insets = useSafeAreaInsets();
  const haptics = useAppHaptics();
  const { t } = useI18n();

  const launchedRef = useRef(false);

  const entryProgress = useSharedValue(0);
  const warpScale = useSharedValue(1);
  const warpOpacity = useSharedValue(1);
  const tunnelBurst = useSharedValue(0);

  useEffect(() => {
    entryProgress.set(
      withSpring(1, { damping: 14, stiffness: 190, mass: 0.82 })
    );
  }, [entryProgress]);

  useEffect(() => {
    if (!isReady || launchedRef.current) return;
    launchedRef.current = true;

    let navTimer: ReturnType<typeof setTimeout> | null = null;

    // Show the lively animated Splash for ~1.15s, then automatically Warp Zoom into Home!
    const warpTimer = setTimeout(() => {
      haptics.lightImpact();

      warpScale.set(
        withSequence(
          withTiming(0.86, { duration: 115, easing: Easing.out(Easing.quad) }),
          withTiming(5.8, { duration: 380, easing: Easing.in(Easing.exp) })
        )
      );
      warpOpacity.set(
        withDelay(
          190,
          withTiming(0, { duration: 240, easing: Easing.in(Easing.quad) })
        )
      );
      tunnelBurst.set(
        withDelay(
          95,
          withTiming(1, { duration: 380, easing: Easing.in(Easing.cubic) })
        )
      );

      if (!settings.hasCompletedOnboarding) {
        updateSettings({ hasCompletedOnboarding: true });
      }

      navTimer = setTimeout(() => {
        triggerWarpEntrance();
        router.replace('/(main)/home');
      }, 415);
    }, 1150);

    return () => {
      clearTimeout(warpTimer);
      if (navTimer) clearTimeout(navTimer);
    };
  }, [
    haptics,
    isReady,
    router,
    settings.hasCompletedOnboarding,
    triggerWarpEntrance,
    tunnelBurst,
    updateSettings,
    warpOpacity,
    warpScale,
  ]);

  const sceneStyle = useAnimatedStyle(() => {
    const e = entryProgress.get();
    return {
      opacity: e * warpOpacity.get(),
      transform: [
        { translateY: interpolate(e, [0, 1], [22, 0]) },
        { scale: interpolate(e, [0, 1], [0.9, 1]) * warpScale.get() },
      ],
    };
  });

  const warpRing1Style = useAnimatedStyle(() => {
    const b = tunnelBurst.get();
    return {
      opacity: interpolate(b, [0, 0.35, 1], [0, 0.45, 0]),
      transform: [{ scale: interpolate(b, [0, 1], [0.28, 4.4]) }],
    };
  });

  const warpRing2Style = useAnimatedStyle(() => {
    const b = tunnelBurst.get();
    return {
      opacity: interpolate(b, [0, 0.5, 1], [0, 0.35, 0]),
      transform: [{ scale: interpolate(b, [0, 1], [0.14, 3.1]) }],
    };
  });

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor: colors.background,
          paddingTop: Math.max(insets.top, 24) + 12,
          paddingBottom: Math.max(insets.bottom, 28) + 12,
        },
      ]}
    >
      {/* Depth Warp Speed Rings */}
      <View style={[StyleSheet.absoluteFill, styles.warpCenter, { pointerEvents: 'none' }]}>
        <Animated.View
          style={[
            styles.warpRing,
            { borderColor: colors.accent },
            warpRing1Style,
          ]}
        />
        <Animated.View
          style={[
            styles.warpRing,
            { borderColor: colors.softAccent },
            warpRing2Style,
          ]}
        />
      </View>

      <Animated.View style={[styles.stage, sceneStyle]}>
        <LingoLogo size={isTablet ? 'lg' : 'md'} showMark={false} />

        <AnimatedCartoonMascot />

        <View style={styles.copyBlock}>
          <Text
            style={[
              isTablet ? typography.displayHero : typography.displayLarge,
              styles.headline,
              { color: colors.primaryText },
            ]}
          >
            {t('welcomeHeadlineLine1')}
            {'\n'}
            <Text style={styles.italicSerif}>{t('welcomeHeadlineLine2')}</Text>
          </Text>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    overflow: 'hidden',
  },
  warpCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  warpRing: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    borderWidth: 3,
  },
  stage: {
    width: '100%',
    maxWidth: 460,
    alignItems: 'center',
    gap: 28,
  },
  mascotStage: {
    width: 260,
    height: 210,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  auraRingOuter: {
    position: 'absolute',
    width: 196,
    height: 196,
    borderRadius: 98,
  },
  auraRingInner: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
  },
  bookCharacter: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  raysWrap: {
    position: 'absolute',
    top: -22,
    right: -12,
  },
  wordBubble: {
    position: 'absolute',
    paddingHorizontal: 13,
    paddingVertical: 6,
  },
  bubbleText: {
    fontFamily: FONT_FAMILIES.serif,
    fontSize: 13,
    fontWeight: '600',
  },
  copyBlock: {
    alignItems: 'center',
    gap: 10,
  },
  headline: {
    textAlign: 'center',
  },
  italicSerif: {
    fontStyle: 'italic',
    fontWeight: '400',
  },
});
