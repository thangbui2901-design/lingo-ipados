import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { LingoIcon } from '@/components/icons';
import { HIT_SLOP, useTheme } from '@/theme';

export interface SearchFieldProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  onSubmitEditing?: () => void;
  autoFocus?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export const SearchField = React.memo(function SearchField({
  value,
  onChangeText,
  placeholder = 'Search...',
  onSubmitEditing,
  autoFocus = false,
  style,
  accessibilityLabel = 'Search',
}: SearchFieldProps) {
  const { colors, typography, radius, subtleShadow } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View
      style={[
        styles.container,
        subtleShadow,
        {
          borderRadius: radius.lg,
          backgroundColor: colors.surface,
        },
        style,
      ]}
    >
      <LingoIcon
        name="search"
        size={18}
        color={focused ? colors.accent : colors.secondaryText}
      />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.tertiaryText}
        autoFocus={autoFocus}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onSubmitEditing={onSubmitEditing}
        accessibilityLabel={accessibilityLabel}
        style={[
          styles.input,
          typography.body,
          { color: colors.primaryText },
        ]}
      />
      {value.length > 0 && (
        <Pressable
          onPress={() => onChangeText('')}
          hitSlop={HIT_SLOP}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          style={styles.clearButton}
        >
          <LingoIcon name="close" size={16} color={colors.secondaryText} />
        </Pressable>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 0,
    paddingHorizontal: 14,
    minHeight: 46,
    gap: 10,
  },
  input: {
    flex: 1,
    paddingVertical: 10,
  },
  clearButton: {
    padding: 4,
  },
});
