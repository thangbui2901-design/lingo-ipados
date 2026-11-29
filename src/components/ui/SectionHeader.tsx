import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { LingoIcon } from '@/components/icons';
import { useAppHaptics } from '@/hooks';
import { HIT_SLOP, useTheme } from '@/theme';

export interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  overline?: string;
  actionLabel?: string;
  onActionPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export const SectionHeader = React.memo(function SectionHeader({
  title,
  subtitle,
  overline,
  actionLabel,
  onActionPress,
  style,
}: SectionHeaderProps) {
  const { colors, typography } = useTheme();
  const haptics = useAppHaptics();

  return (
    <View style={[styles.container, style]}>
      <View style={styles.textGroup}>
        {overline && (
          <Text
            style={[
              typography.overline,
              styles.overline,
              { color: colors.accent },
            ]}
          >
            {overline}
          </Text>
        )}
        <Text
          style={[typography.h2, { color: colors.primaryText }]}
          accessibilityRole="header"
        >
          {title}
        </Text>
        {subtitle && (
          <Text
            style={[
              typography.bodySmall,
              styles.subtitle,
              { color: colors.secondaryText },
            ]}
          >
            {subtitle}
          </Text>
        )}
      </View>

      {actionLabel && onActionPress && (
        <Pressable
          onPress={() => {
            haptics.selection();
            onActionPress();
          }}
          hitSlop={HIT_SLOP}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          style={({ pressed }) => [
            styles.actionButton,
            { opacity: pressed ? 0.65 : 1 },
          ]}
        >
          <Text style={[typography.buttonSmall, { color: colors.accentText }]}>
            {actionLabel}
          </Text>
          <LingoIcon name="chevronRight" size={16} color={colors.accentText} />
        </Pressable>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
  },
  textGroup: {
    flex: 1,
  },
  overline: {
    marginBottom: 4,
  },
  subtitle: {
    marginTop: 4,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 4,
  },
});
