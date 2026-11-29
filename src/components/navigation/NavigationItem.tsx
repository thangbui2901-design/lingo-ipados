import React, { useEffect } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';

import { LingoIcon } from '@/components/icons';
import { useAppHaptics } from '@/hooks';
import { MOTION, useTheme } from '@/theme';
import type { MainNavItemConfig } from '@/types';

export interface NavigationItemProps {
  item: MainNavItemConfig;
  active: boolean;
  variant: 'sidebar' | 'tab';
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}

export const NavigationItem = React.memo(function NavigationItem({
  item,
  active,
  variant,
  onPress,
  style,
}: NavigationItemProps) {
  const { colors, typography, radius } = useTheme();
  const haptics = useAppHaptics();
  const pressScale = useSharedValue(1);
  const iconPop = useSharedValue(1);

  useEffect(() => {
    if (active) {
      iconPop.set(
        withSequence(
          withSpring(1.16, MOTION.springPlayful),
          withSpring(1, MOTION.springSnappy)
        )
      );
    }
  }, [active, iconPop]);

  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.get() }],
  }));

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: iconPop.get() }],
  }));

  const handlePress = () => {
    haptics.selection();
    onPress();
  };

  if (variant === 'sidebar') {
    const iconColor = active
      ? colors.sidebarActiveText
      : colors.sidebarSecondaryText;
    const textColor = active ? colors.sidebarActiveText : colors.sidebarText;

    return (
      <Animated.View style={[pressStyle, style]}>
        <Pressable
          onPress={handlePress}
          onPressIn={() => {
            pressScale.set(withSpring(0.96, MOTION.springSnappy));
          }}
          onPressOut={() => {
            pressScale.set(withSpring(1, MOTION.springSnappy));
          }}
          accessibilityRole="tab"
          accessibilityState={{ selected: active }}
          accessibilityLabel={item.label}
          style={({ pressed }) => [
            styles.sidebarItem,
            {
              borderRadius: radius.md,
              backgroundColor: active
                ? colors.sidebarActiveBg
                : pressed
                  ? colors.sidebarSurface
                  : 'transparent',
            },
          ]}
        >
          <Animated.View style={iconStyle}>
            <LingoIcon
              name={item.icon}
              size={19}
              color={iconColor}
              strokeWidth={active ? 2 : 1.7}
            />
          </Animated.View>
          <Text
            style={[
              typography.button,
              styles.sidebarLabel,
              {
                color: textColor,
                fontWeight: active ? '600' : '400',
              },
            ]}
            numberOfLines={1}
          >
            {item.label}
          </Text>
        </Pressable>
      </Animated.View>
    );
  }

  const tabIconColor = active ? colors.accent : colors.secondaryText;
  const tabLabelColor = active ? colors.accentText : colors.secondaryText;

  return (
    <Animated.View style={[styles.tabFlex, pressStyle, style]}>
      <Pressable
        onPress={handlePress}
        onPressIn={() => {
          pressScale.set(withSpring(0.92, MOTION.springSnappy));
        }}
        onPressOut={() => {
          pressScale.set(withSpring(1, MOTION.springPlayful));
        }}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        accessibilityLabel={item.label}
        style={({ pressed }) => [
          styles.tabItem,
          { opacity: pressed ? 0.78 : 1 },
        ]}
      >
        <Animated.View
          style={[
            styles.tabIconPill,
            {
              borderRadius: radius.pill,
              backgroundColor: active ? colors.softAccent : 'transparent',
            },
            iconStyle,
          ]}
        >
          <LingoIcon
            name={item.icon}
            size={20}
            color={tabIconColor}
            strokeWidth={active ? 2.1 : 1.75}
          />
        </Animated.View>
        <Text
          style={[
            typography.caption,
            styles.tabLabel,
            {
              color: tabLabelColor,
              fontWeight: active ? '700' : '500',
            },
          ]}
          numberOfLines={1}
        >
          {item.shortLabel}
        </Text>
      </Pressable>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  sidebarItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  sidebarLabel: {
    flex: 1,
  },
  tabFlex: {
    flex: 1,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 8,
    paddingBottom: 4,
    minHeight: 54,
    gap: 3,
  },
  tabIconPill: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 11,
  },
});
