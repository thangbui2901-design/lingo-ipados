import { Platform, type ViewStyle } from 'react-native';

export const SPACING = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 44,
} as const;

export const RADIUS = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const BREAKPOINTS = {
  tablet: 768,
  splitDetail: 900,
  desktop: 1024,
  wide: 1200,
} as const;

export const HIT_SLOP = {
  top: 8,
  right: 8,
  bottom: 8,
  left: 8,
} as const;

export function createCardShadow(shadowColor: string, isDark: boolean): ViewStyle {
  if (Platform.OS === 'ios') {
    return {
      shadowColor: isDark ? '#000000' : '#4A3C2C',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: isDark ? 0.38 : 0.08,
      shadowRadius: 18,
    };
  }
  if (Platform.OS === 'android') {
    return {
      elevation: isDark ? 5 : 3,
    };
  }
  return {
    boxShadow: isDark
      ? '0px 8px 26px rgba(0, 0, 0, 0.44), 0px 0px 18px rgba(236, 154, 94, 0.05)'
      : '0px 6px 22px rgba(42, 34, 24, 0.065), 0px 0px 16px rgba(232, 139, 72, 0.05)',
  } as ViewStyle;
}

export function createSubtleShadow(shadowColor: string, isDark: boolean): ViewStyle {
  if (Platform.OS === 'ios') {
    return {
      shadowColor: isDark ? '#000000' : '#4A3C2C',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: isDark ? 0.28 : 0.055,
      shadowRadius: 12,
    };
  }
  if (Platform.OS === 'android') {
    return {
      elevation: 2,
    };
  }
  return {
    boxShadow: isDark
      ? '0px 4px 16px rgba(0, 0, 0, 0.36), 0px 0px 12px rgba(236, 154, 94, 0.04)'
      : '0px 4px 16px rgba(42, 34, 24, 0.055), 0px 0px 10px rgba(232, 139, 72, 0.04)',
  } as ViewStyle;
}
