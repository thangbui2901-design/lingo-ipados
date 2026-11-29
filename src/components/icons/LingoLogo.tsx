import React from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { FONT_FAMILIES, useTheme } from '@/theme';

export interface LingoLogoProps {
  variant?: 'default' | 'sidebar';
  size?: 'sm' | 'md' | 'lg';
  showMark?: boolean;
  style?: ViewStyle;
}

const SIZE_MAP = {
  sm: { fontSize: 22, markWidth: 28, markHeight: 20 },
  md: { fontSize: 28, markWidth: 36, markHeight: 26 },
  lg: { fontSize: 36, markWidth: 48, markHeight: 34 },
} as const;

export function LingoLogo({
  variant = 'default',
  size = 'md',
  showMark = false,
  style,
}: LingoLogoProps) {
  const { colors } = useTheme();
  const dimensions = SIZE_MAP[size];

  const primaryColor =
    variant === 'sidebar' ? colors.sidebarText : colors.primaryText;
  const accentColor = colors.accent;

  return (
    <View
      style={[styles.container, style]}
      accessibilityRole="header"
      accessibilityLabel="Lingo"
    >
      {showMark && (
        <Svg
          width={dimensions.markWidth}
          height={dimensions.markHeight}
          viewBox="0 0 64 46"
          style={styles.mark}
        >
          {/* Left open book page */}
          <Path
            d="M31 38C25 30 14 27 4 30L10 11C19 9 27 13 31 20V38Z"
            fill={primaryColor}
          />
          {/* Right open book page in Terracotta */}
          <Path
            d="M33 38C39 30 50 27 60 30L54 11C45 9 37 13 33 20V38Z"
            fill={accentColor}
          />
          {/* Subtle page highlight curves */}
          <Path
            d="M6.5 26.5C15 24 24 27 29.5 33"
            stroke={variant === 'sidebar' ? colors.sidebar : colors.background}
            strokeWidth={2.2}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M57.5 26.5C49 24 40 27 34.5 33"
            stroke={variant === 'sidebar' ? colors.sidebar : colors.background}
            strokeWidth={2.2}
            strokeLinecap="round"
            fill="none"
          />
          {/* Terracotta Editorial Rays */}
          <Path
            d="M49 7.5L51 2.2M55.5 11.5L60.2 8.2M57.5 17.5L62.5 16.5"
            stroke={accentColor}
            strokeWidth={2.8}
            strokeLinecap="round"
          />
        </Svg>
      )}
      <Text
        style={[
          styles.wordmark,
          {
            fontSize: dimensions.fontSize,
            lineHeight: Math.round(dimensions.fontSize * 1.15),
            color: primaryColor,
          },
        ]}
      >
        Lingo
        <Text style={{ color: accentColor }}>.</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mark: {
    marginRight: 8,
  },
  wordmark: {
    fontFamily: FONT_FAMILIES.serif,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
});
