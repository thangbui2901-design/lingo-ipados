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
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { LingoIcon } from '@/components/icons';
import { useAppHaptics } from '@/hooks';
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
  'vocabulary',
  'review',
  'home',
  'progress',
  'settings',
];

const TAB_ITEMS = BOTTOM_TAB_ORDER.map((key) =>
  MAIN_NAV_ITEMS.find((item) => item.key === key && item.showInBottomTabs)
).filter((item): item is MainNavItemConfig => item !== undefined);
const TAB_COUNT = TAB_ITEMS.length;

const BAR_HEIGHT = 64;
const TOP_OFFSET = 24;
const TOTAL_HEIGHT = BAR_HEIGHT + TOP_OFFSET;
const CORNER_R = 26;
const CIRCLE_SIZE = 50;
const CIRCLE_R = CIRCLE_SIZE / 2;
const CRADLE_DEPTH = 31;
const HALF_NOTCH = 44;
const INNER_PAD_X = 12;

const DOCK_SPRING = {
  damping: 22,
  stiffness: 290,
  mass: 0.72,
} as const;

/**
 * Builds ONE static wide dock ribbon with a concave cradle centered at `ribbonWidth / 2`.
 * Moving the notch across tabs is then a pure GPU `translateX` — ZERO SVG path
 * re-parsing, ZERO JS frame loops, locked 120fps on iPhone Expo Go & Web!
 */
function buildStaticNotchRibbonPath(ribbonWidth: number): string {
  const mid = ribbonWidth / 2;
  const L = mid - HALF_NOTCH;
  const R = mid + HALF_NOTCH;
  const shoulderPull = 17;
  const cradlePull = 26;

  return [
    `M 0 0`,
    `L ${L} 0`,
    `C ${L + shoulderPull} 0, ${mid - cradlePull} ${CRADLE_DEPTH}, ${mid} ${CRADLE_DEPTH}`,
    `C ${mid + cradlePull} ${CRADLE_DEPTH}, ${R - shoulderPull} 0, ${R} 0`,
    `L ${ribbonWidth} 0`,
    `L ${ribbonWidth} ${BAR_HEIGHT}`,
    `L 0 ${BAR_HEIGHT}`,
    `Z`,
  ].join(' ');
}

const DockSlotItem = React.memo(function DockSlotItem({
  item,
  index,
  isActive,
  animIndex,
  inactiveColor,
  onSelectItem,
}: {
  item: MainNavItemConfig;
  index: number;
  isActive: boolean;
  animIndex: SharedValue<number>;
  inactiveColor: string;
  onSelectItem: (item: MainNavItemConfig) => void;
}) {
  const iconAnimatedStyle = useAnimatedStyle(() => {
    const dist = Math.abs(animIndex.get() - index);
    const raw = (dist - 0.18) / 0.45;
    const opacity = raw < 0 ? 0 : raw > 1 ? 1 : raw;
    return {
      opacity,
      transform: [{ scale: 0.86 + opacity * 0.14 }],
    };
  });

  return (
    <Pressable
      onPress={() => onSelectItem(item)}
      accessibilityRole="tab"
      accessibilityState={{ selected: isActive }}
      accessibilityLabel={item.label}
      style={styles.slotPressable}
    >
      <Animated.View style={iconAnimatedStyle}>
        <LingoIcon
          name={item.icon}
          size={22}
          color={inactiveColor}
          strokeWidth={1.75}
        />
      </Animated.View>
    </Pressable>
  );
});

export const BottomTabBar = React.memo(function BottomTabBar({
  activeRoute,
  onSelectRoute,
}: BottomTabBarProps) {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const haptics = useAppHaptics();

  const targetIndex = Math.max(
    0,
    TAB_ITEMS.findIndex((item) => item.key === activeRoute)
  );

  const [barWidth, setBarWidth] = useState(0);
  const animIndex = useSharedValue(targetIndex);
  const targetIndexShared = useSharedValue(targetIndex);

  useEffect(() => {
    targetIndexShared.set(targetIndex);
    animIndex.set(withSpring(targetIndex, DOCK_SPRING));
  }, [animIndex, targetIndex, targetIndexShared]);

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

  const activeItem = TAB_ITEMS[targetIndex] ?? TAB_ITEMS[0];
  // Dark mode → warm lifted mocha dock (gradient + rim light) that floats above
  // the espresso canvas. Light mode → clean ivory-white dock on the warm canvas.
  const dockFill = isDark ? 'url(#dockMochaGrad)' : '#FFFCF7';
  const inactiveIconColor = isDark ? '#D2C7B9' : '#9A9086';

  const ribbonWidth = barWidth > 0 ? barWidth * 2 + 240 : 0;
  const staticRibbonPath = useMemo(() => {
    if (ribbonWidth <= 0) return '';
    return buildStaticNotchRibbonPath(ribbonWidth);
  }, [ribbonWidth]);

  const dockShadow: ViewStyle = useMemo(() => {
    if (Platform.OS === 'ios') {
      return {
        shadowColor: isDark ? '#000000' : '#261D15',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: isDark ? 0.6 : 0.13,
        shadowRadius: 18,
      };
    }
    if (Platform.OS === 'android') {
      return { elevation: 10 };
    }
    return {
      boxShadow: isDark
        ? '0px 12px 30px rgba(0, 0, 0, 0.62)'
        : '0px 10px 28px rgba(38, 29, 21, 0.13)',
    } as ViewStyle;
  }, [isDark]);

  const orbShadow: ViewStyle = useMemo(() => {
    if (Platform.OS === 'ios') {
      return {
        shadowColor: colors.accent,
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.35,
        shadowRadius: 10,
      };
    }
    if (Platform.OS === 'android') {
      return { elevation: 8 };
    }
    return {
      boxShadow: '0px 6px 16px rgba(232, 139, 72, 0.38)',
    } as ViewStyle;
  }, [colors.accent]);

  // 100% GPU translateX for the pre-rasterized notch ribbon
  const ribbonAnimStyle = useAnimatedStyle(() => {
    const innerWidth = Math.max(1, barWidth - INNER_PAD_X * 2);
    const slotWidth = innerWidth / TAB_COUNT;
    const cx = INNER_PAD_X + slotWidth * (animIndex.get() + 0.5);
    return {
      transform: [{ translateX: cx - ribbonWidth / 2 }],
    };
  }, [barWidth, ribbonWidth]);

  // 100% GPU transform for the elevated Terracotta active circle
  const orbAnimStyle = useAnimatedStyle(() => {
    const innerWidth = Math.max(1, barWidth - INNER_PAD_X * 2);
    const slotWidth = innerWidth / TAB_COUNT;
    const pos = animIndex.get();
    const cx = INNER_PAD_X + slotWidth * (pos + 0.5);
    const dist = Math.abs(targetIndexShared.get() - pos);
    const dipY = dist * 2.8 > 4.5 ? 4.5 : dist * 2.8;
    const scale = 1 - (dist * 0.04 > 0.07 ? 0.07 : dist * 0.04);

    return {
      transform: [
        { translateX: cx - CIRCLE_R },
        { translateY: TOP_OFFSET - CIRCLE_R + dipY },
        { scale },
      ],
    };
  }, [barWidth]);

  const bottomOffset = Math.max(insets.bottom, 12);

  return (
    <View
      style={[
        styles.outerHost,
        {
          bottom: bottomOffset,
          paddingLeft: Math.max(insets.left, 16),
          paddingRight: Math.max(insets.right, 16),
        },
      ]}
      accessibilityRole="tablist"
      accessibilityLabel="Main navigation"
    >
      <View onLayout={handleLayout} style={styles.dockWrapper}>
        {barWidth > 0 && (
          <>
            {/* Rounded Shadowed Bar Frame with Clipped Sliding Notch Ribbon */}
            <View style={[styles.barShadowHost, dockShadow]}>
              <View style={styles.barClipMask}>
                <Animated.View
                  style={[
                    styles.ribbonHost,
                    { width: ribbonWidth },
                    ribbonAnimStyle,
                  ]}
                >
                  <Svg
                    width={ribbonWidth}
                    height={BAR_HEIGHT}
                    viewBox={`0 0 ${ribbonWidth} ${BAR_HEIGHT}`}
                  >
                    <Defs>
                      <LinearGradient id="dockMochaGrad" x1="0" y1="0" x2="0" y2="1">
                        <Stop offset="0%" stopColor="#4A4038" />
                        <Stop offset="100%" stopColor="#332C26" />
                      </LinearGradient>
                    </Defs>
                    <Path
                      d={staticRibbonPath}
                      fill={dockFill}
                      stroke={
                        isDark
                          ? 'rgba(255, 228, 200, 0.16)'
                          : 'rgba(38, 29, 21, 0.06)'
                      }
                      strokeWidth={1.5}
                    />
                  </Svg>
                </Animated.View>
              </View>
            </View>

            {/* Elevated Floating Active Terracotta Orb */}
            <Animated.View
              style={[
                styles.floatingOrb,
                orbShadow,
                { backgroundColor: colors.accent },
                orbAnimStyle,
              ]}
            >
              <LingoIcon
                name={activeItem.icon}
                size={22}
                color="#FFFCF7"
                strokeWidth={2.1}
              />
            </Animated.View>
          </>
        )}

        {/* Interactive Tab Slots */}
        <View style={styles.slotsRow}>
          {TAB_ITEMS.map((item, idx) => (
            <DockSlotItem
              key={item.key}
              item={item}
              index={idx}
              isActive={item.key === activeRoute}
              animIndex={animIndex}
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
  dockWrapper: {
    width: '100%',
    maxWidth: 420,
    height: TOTAL_HEIGHT,
    position: 'relative',
  },
  barShadowHost: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: TOP_OFFSET,
    height: BAR_HEIGHT,
    borderRadius: CORNER_R,
    pointerEvents: 'none',
  },
  barClipMask: {
    flex: 1,
    borderRadius: CORNER_R,
    overflow: 'hidden',
  },
  ribbonHost: {
    height: BAR_HEIGHT,
  },
  floatingOrb: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    borderRadius: CIRCLE_R,
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none',
    zIndex: 3,
  },
  slotsRow: {
    position: 'absolute',
    left: INNER_PAD_X,
    right: INNER_PAD_X,
    top: TOP_OFFSET,
    height: BAR_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 4,
  },
  slotPressable: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
