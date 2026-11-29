import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useAppHaptics } from '@/hooks';
import { useTheme } from '@/theme';

export interface CategoryChipProps {
  label: string;
  selected?: boolean;
  count?: number;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export const CategoryChip = React.memo(function CategoryChip({
  label,
  selected = false,
  count,
  onPress,
  style,
}: CategoryChipProps) {
  const { colors, typography, radius, subtleShadow } = useTheme();
  const haptics = useAppHaptics();

  return (
    <Pressable
      onPress={() => {
        if (!onPress) return;
        haptics.selection();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={count !== undefined ? `${label}, ${count}` : label}
      style={({ pressed }) => [
        styles.chip,
        !selected && subtleShadow,
        {
          borderRadius: radius.pill,
          backgroundColor: selected
            ? colors.softAccent
            : pressed
              ? colors.surfaceSubtle
              : colors.surface,
        },
        pressed && styles.pressedScale,
        style,
      ]}
    >
      <Text
        style={[
          typography.buttonSmall,
          {
            color: selected ? colors.accentText : colors.secondaryText,
            fontWeight: selected ? '700' : '500',
          },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
      {count !== undefined && (
        <Text
          style={[
            typography.caption,
            styles.count,
            {
              color: selected ? colors.accentText : colors.tertiaryText,
            },
          ]}
        >
          {count}
        </Text>
      )}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 0,
    gap: 6,
  },
  pressedScale: {
    transform: [{ scale: 0.94 }],
  },
  count: {
    fontWeight: '600',
  },
});
