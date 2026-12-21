import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LingoIcon } from '@/components/icons';
import { useAppHaptics } from '@/hooks';
import { useI18n, type TranslationKey } from '@/i18n';
import { useTheme } from '@/theme';
import {
  MAIN_NAV_ITEMS,
  type MainNavItemConfig,
  type MainRouteKey,
} from '@/types';

export interface BottomTabBarProps {
  activeRoute: MainRouteKey;
  onSelectRoute: (item: MainNavItemConfig) => void;
}

const BOTTOM_TAB_ORDER: readonly MainRouteKey[] = [
  'home',
  'vocabulary',
  'review',
  'progress',
  'settings',
];

const NAV_LABEL_KEY: Record<MainRouteKey, TranslationKey> = {
  home: 'navHome',
  vocabulary: 'navVocabulary',
  review: 'navReview',
  progress: 'navProgress',
  settings: 'navSettings',
};

const TAB_ITEMS = BOTTOM_TAB_ORDER.map((key) =>
  MAIN_NAV_ITEMS.find((item) => item.key === key && item.showInBottomTabs)
).filter((item): item is MainNavItemConfig => item !== undefined);

const TAB_COUNT = TAB_ITEMS.length;
const BAR_HEIGHT = 60;
const INNER_PAD = 7;
const PILL_HEIGHT = BAR_HEIGHT - INNER_PAD * 2;
const PILL_SPRING = {
  damping: 20,
  stiffness: 280,
  mass: 0.72,
} as const;

const TabSlot = React.memo(function TabSlot({
  item,
  index,
  isActive,
  label,
  animIndex,
  activeColor,
  inactiveColor,
  onSelectItem,
}: {
  item: MainNavItemConfig;
  index: number;
  isActive: boolean;
  label: string;
  animIndex: SharedValue<number>;
  activeColor: string;
  inactiveColor: string;
  onSelectItem: (item: MainNavItemConfig) => void;
}) {
  const iconAnimStyle = useAnimatedStyle(() => {
    const dist = Math.abs(animIndex.get() - index);
    const proximity = dist >= 1 ? 0 : 1 - dist;
    return {
      transform: [{ scale: 1 + proximity * 0.08 }],
    };
  });

  return (
    <Pressable
      onPress={() => onSelectItem(item)}
      accessibilityRole="tab"
      accessibilityState={{ selected: isActive }}
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.slotPressable,
        pressed && !isActive && styles.slotPressed,
      ]}
    >
      <Animated.View style={iconAnimStyle}>
        <LingoIcon
          name={item.icon}
          size={isActive ? 22 : 21}
          color={isActive ? activeColor : inactiveColor}
          strokeWidth={isActive ? 2.15 : 1.75}
        />
      </Animated.View>
    </Pressable>
  );
});

/**
 * Sleek Floating Capsule Dock with a 100% GPU-animated sliding Terracotta pill.
 * Home is centered between Vocabulary/Review and Progress/Settings across both
 * iPhone and iPad.
 */
export const BottomTabBar = React.memo(function BottomTabBar({
  activeRoute,
  onSelectRoute,
}: BottomTabBarProps) {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const haptics = useAppHaptics();
  const { t } = useI18n();

  const targetIndex = Math.max(
    0,
    TAB_ITEMS.findIndex((item) => item.key === activeRoute)
  );

  const [barWidth, setBarWidth] = useState(0);
  const animIndex = useSharedValue(targetIndex);

  useEffect(() => {
    animIndex.set(withSpring(targetIndex, PILL_SPRING));
  }, [animIndex, targetIndex]);

  const handleSelectSlot = useCallback(
    (item: MainNavItemConfig) => {
      if (item.key === activeRoute) return;
      haptics.selection();
      onSelectRoute(item);
    },
    [activeRoute, haptics, onSelectRoute]
  );

  const handleLayout = (event: LayoutChangeEvent) => {
    const nextWidth = Math.round(event.nativeEvent.layout.width);
    if (nextWidth > 0 && nextWidth !== barWidth) {
      setBarWidth(nextWidth);
    }
  };

  const innerWidth = Math.max(0, barWidth - INNER_PAD * 2);
  const slotWidth = TAB_COUNT > 0 ? innerWidth / TAB_COUNT : 0;
  const pillWidth = Math.max(48, Math.min(slotWidth - 4, 68));
  const pillInsetX = (slotWidth - pillWidth) / 2;

  const pillAnimStyle = useAnimatedStyle(() => {
    if (slotWidth <= 0) {
      return { opacity: 0, transform: [{ translateX: 0 }] };
    }
    const pos = animIndex.get();
    const x = INNER_PAD + pos * slotWidth + pillInsetX;
    return {
      opacity: 1,
      transform: [{ translateX: x }],
    };
  }, [pillInsetX, slotWidth]);

  const dockShadow: ViewStyle = useMemo(() => {
    if (Platform.OS === 'ios') {
      return {
        shadowColor: isDark ? '#000000' : '#261D15',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: isDark ? 0.56 : 0.12,
        shadowRadius: 22,
      };
    }
    if (Platform.OS === 'android') {
      return { elevation: 10 };
    }
    return {
      boxShadow: isDark
        ? '0px 14px 34px rgba(0, 0, 0, 0.58)'
        : '0px 10px 28px rgba(38, 29, 21, 0.12)',
    } as ViewStyle;
  }, [isDark]);

  const pillShadow: ViewStyle = useMemo(() => {
    if (Platform.OS === 'ios') {
      return {
        shadowColor: colors.accent,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: isDark ? 0.42 : 0.32,
        shadowRadius: 10,
      };
    }
    if (Platform.OS === 'android') {
      return { elevation: 4 };
    }
    return {
      boxShadow: isDark
        ? '0px 6px 16px rgba(232, 139, 72, 0.36)'
        : '0px 5px 14px rgba(232, 139, 72, 0.32)',
    } as ViewStyle;
  }, [colors.accent, isDark]);

  const dockBg = isDark ? '#27231F' : '#FFFCF7';
  const dockBorder = isDark
    ? 'rgba(255, 240, 224, 0.11)'
    : 'rgba(38, 29, 21, 0.08)';
  const inactiveIconColor = isDark ? '#AFA59A' : '#8F857B';
  const bottomOffset = Math.max(insets.bottom, 12);

  return (
    <View
      style={[
        styles.outerHost,
        {
          bottom: bottomOffset,
          paddingLeft: Math.max(insets.left, 18),
          paddingRight: Math.max(insets.right, 18),
        },
      ]}
      accessibilityRole="tablist"
      accessibilityLabel="Main navigation"
    >
      <View
        onLayout={handleLayout}
        style={[
          styles.capsuleDock,
          dockShadow,
          {
            backgroundColor: dockBg,
            borderColor: dockBorder,
          },
        ]}
      >
        {/* Sliding Active Terracotta Capsule */}
        {slotWidth > 0 && (
          <Animated.View
            style={[
              styles.slidingPill,
              pillShadow,
              {
                width: pillWidth,
                backgroundColor: colors.accent,
              },
              pillAnimStyle,
            ]}
          />
        )}

        {/* Interactive Tab Slots */}
        <View style={styles.slotsRow}>
          {TAB_ITEMS.map((item, idx) => (
            <TabSlot
              key={item.key}
              item={item}
              index={idx}
              isActive={item.key === activeRoute}
              label={t(NAV_LABEL_KEY[item.key])}
              animIndex={animIndex}
              activeColor="#FFFCF7"
              inactiveColor={inactiveIconColor}
              onSelectItem={handleSelectSlot}
            />
          ))}
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  outerHost: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    pointerEvents: 'box-none',
    zIndex: 40,
  },
  capsuleDock: {
    width: '100%',
    maxWidth: 388,
    height: BAR_HEIGHT,
    borderRadius: BAR_HEIGHT / 2,
    borderWidth: 1,
    justifyContent: 'center',
    position: 'relative',
  },
  slidingPill: {
    position: 'absolute',
    top: INNER_PAD - 1,
    left: 0,
    height: PILL_HEIGHT,
    borderRadius: PILL_HEIGHT / 2,
    pointerEvents: 'none',
  },
  slotsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: INNER_PAD,
  },
  slotPressable: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotPressed: {
    opacity: 0.65,
    transform: [{ scale: 0.9 }],
  },
});
