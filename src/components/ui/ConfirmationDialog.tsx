import React, { useEffect } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { MOTION, useTheme } from '@/theme';
import { Button } from './Button';

export interface ConfirmationDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmationDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmationDialogProps) {
  const { colors, typography, radius, cardShadow } = useTheme();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      progress.set(0);
      progress.set(withSpring(1, MOTION.springSnappy));
    } else {
      progress.set(withTiming(0, { duration: MOTION.durationFast }));
    }
  }, [progress, visible]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: progress.get(),
  }));

  const dialogStyle = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      opacity: p,
      transform: [
        { scale: interpolate(p, [0, 1], [0.91, 1]) },
        { translateY: interpolate(p, [0, 1], [10, 0]) },
      ],
    };
  });

  if (!visible) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      supportedOrientations={[
        'portrait',
        'portrait-upside-down',
        'landscape',
        'landscape-left',
        'landscape-right',
      ]}
      onRequestClose={onCancel}
    >
      <View style={styles.backdrop}>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: colors.overlay },
            backdropStyle,
          ]}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={loading ? undefined : onCancel}
            accessibilityRole="button"
            accessibilityLabel="Close dialog"
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.dialog,
            cardShadow,
            {
              backgroundColor: colors.surface,
              borderRadius: radius.xl,
            },
            dialogStyle,
          ]}
          accessibilityViewIsModal
        >
          <Text
            style={[typography.h2, styles.title, { color: colors.primaryText }]}
          >
            {title}
          </Text>
          <Text
            style={[
              typography.body,
              styles.message,
              { color: colors.secondaryText },
            ]}
          >
            {message}
          </Text>

          <View style={styles.actions}>
            <Button
              label={cancelLabel}
              variant="secondary"
              size="md"
              disabled={loading}
              onPress={onCancel}
              style={styles.actionBtn}
              fullWidth
            />
            <Button
              label={confirmLabel}
              variant={destructive ? 'danger' : 'primary'}
              size="md"
              loading={loading}
              onPress={onConfirm}
              style={styles.actionBtn}
              fullWidth
            />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  dialog: {
    width: '100%',
    maxWidth: 420,
    borderWidth: 0,
    padding: 24,
  },
  title: {
    marginBottom: 10,
  },
  message: {
    marginBottom: 24,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  actionBtn: {
    flex: 1,
  },
});
