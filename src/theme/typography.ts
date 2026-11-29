import { Platform, type TextStyle } from 'react-native';

import type { TextSizePreset } from '@/types';

export const FONT_FAMILIES = {
  serif: Platform.select({
    ios: 'Georgia',
    android: 'serif',
    default: 'Georgia, "Times New Roman", serif',
  }),
  sans: Platform.select({
    ios: 'System',
    android: 'sans-serif',
    default: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  }),
  mono: Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    default: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  }),
} as const;

export const TEXT_SCALE_MULTIPLIERS: Record<TextSizePreset, number> = {
  small: 0.92,
  medium: 1.0,
  large: 1.12,
};

export interface TypographyScale {
  displayHero: TextStyle;
  displayLarge: TextStyle;
  wordTitle: TextStyle;
  h1: TextStyle;
  h2: TextStyle;
  h3: TextStyle;
  subtitle: TextStyle;
  bodyLarge: TextStyle;
  body: TextStyle;
  bodySmall: TextStyle;
  phonetic: TextStyle;
  caption: TextStyle;
  overline: TextStyle;
  button: TextStyle;
  buttonSmall: TextStyle;
  metricLarge: TextStyle;
  metricMedium: TextStyle;
}

function scale(value: number, factor: number): number {
  return Math.round(value * factor);
}

export function createTypography(textSize: TextSizePreset = 'medium'): TypographyScale {
  const f = TEXT_SCALE_MULTIPLIERS[textSize];

  return {
    displayHero: {
      fontFamily: FONT_FAMILIES.serif,
      fontSize: scale(40, f),
      lineHeight: scale(48, f),
      fontWeight: '700',
      letterSpacing: -0.6,
    },
    displayLarge: {
      fontFamily: FONT_FAMILIES.serif,
      fontSize: scale(32, f),
      lineHeight: scale(40, f),
      fontWeight: '700',
      letterSpacing: -0.4,
    },
    wordTitle: {
      fontFamily: FONT_FAMILIES.serif,
      fontSize: scale(28, f),
      lineHeight: scale(34, f),
      fontWeight: '700',
      letterSpacing: -0.3,
    },
    h1: {
      fontFamily: FONT_FAMILIES.serif,
      fontSize: scale(24, f),
      lineHeight: scale(31, f),
      fontWeight: '700',
      letterSpacing: -0.2,
    },
    h2: {
      fontFamily: FONT_FAMILIES.serif,
      fontSize: scale(20, f),
      lineHeight: scale(26, f),
      fontWeight: '700',
      letterSpacing: -0.15,
    },
    h3: {
      fontFamily: FONT_FAMILIES.sans,
      fontSize: scale(17, f),
      lineHeight: scale(23, f),
      fontWeight: '600',
      letterSpacing: -0.1,
    },
    subtitle: {
      fontFamily: FONT_FAMILIES.sans,
      fontSize: scale(15, f),
      lineHeight: scale(22, f),
      fontWeight: '400',
    },
    bodyLarge: {
      fontFamily: FONT_FAMILIES.sans,
      fontSize: scale(16, f),
      lineHeight: scale(25, f),
      fontWeight: '400',
    },
    body: {
      fontFamily: FONT_FAMILIES.sans,
      fontSize: scale(15, f),
      lineHeight: scale(22, f),
      fontWeight: '400',
    },
    bodySmall: {
      fontFamily: FONT_FAMILIES.sans,
      fontSize: scale(13, f),
      lineHeight: scale(19, f),
      fontWeight: '400',
    },
    phonetic: {
      fontFamily: FONT_FAMILIES.sans,
      fontSize: scale(14, f),
      lineHeight: scale(20, f),
      fontWeight: '400',
      letterSpacing: 0.2,
    },
    caption: {
      fontFamily: FONT_FAMILIES.sans,
      fontSize: scale(12, f),
      lineHeight: scale(16, f),
      fontWeight: '500',
    },
    overline: {
      fontFamily: FONT_FAMILIES.sans,
      fontSize: scale(11, f),
      lineHeight: scale(14, f),
      fontWeight: '700',
      letterSpacing: 1.2,
      textTransform: 'uppercase',
    },
    button: {
      fontFamily: FONT_FAMILIES.sans,
      fontSize: scale(15, f),
      lineHeight: scale(20, f),
      fontWeight: '600',
      letterSpacing: 0.1,
    },
    buttonSmall: {
      fontFamily: FONT_FAMILIES.sans,
      fontSize: scale(13, f),
      lineHeight: scale(18, f),
      fontWeight: '600',
    },
    metricLarge: {
      fontFamily: FONT_FAMILIES.serif,
      fontSize: scale(34, f),
      lineHeight: scale(40, f),
      fontWeight: '700',
      letterSpacing: -0.5,
    },
    metricMedium: {
      fontFamily: FONT_FAMILIES.serif,
      fontSize: scale(24, f),
      lineHeight: scale(30, f),
      fontWeight: '700',
    },
  };
}
