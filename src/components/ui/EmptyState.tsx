import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { LingoIcon, type IconName } from '@/components/icons';
import { useTheme } from '@/theme';
import { Button } from './Button';

export interface EmptyStateProps {
  icon?: IconName;
  title: string;
  description: string;
  actionLabel?: string;
  onActionPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function EmptyState({
  icon = 'bookOpen',
  title,
  description,
  actionLabel,
  onActionPress,
  style,
}: EmptyStateProps) {
  const { colors, typography, radius } = useTheme();

  return (
    <View style={[styles.container, style]}>
      <View
        style={[
          styles.iconCircle,
          {
            backgroundColor: colors.softAccent,
            borderRadius: radius.pill,
          },
        ]}
      >
        <LingoIcon name={icon} size={26} color={colors.accentText} />
      </View>

      <Text
        style={[
          typography.h2,
          styles.title,
          { color: colors.primaryText },
        ]}
      >
        {title}
      </Text>

      <Text
        style={[
          typography.body,
          styles.description,
          { color: colors.secondaryText },
        ]}
      >
        {description}
      </Text>

      {actionLabel && onActionPress && (
        <View style={styles.actionWrapper}>
          <Button label={actionLabel} onPress={onActionPress} variant="primary" />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 24,
  },
  iconCircle: {
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    textAlign: 'center',
    marginBottom: 8,
  },
  description: {
    textAlign: 'center',
    maxWidth: 360,
  },
  actionWrapper: {
    marginTop: 20,
  },
});
