import React, { useCallback, useEffect, useRef } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useResponsiveLayout } from '@/hooks';
import { MOTION, useTheme } from '@/theme';
import { IconButton } from './IconButton';

export interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  scrollable?: boolean;
  maxWidth?: number;
  children: React.ReactNode;
}

function AnimatedSheetBody({
  onFinishClose,
  title,
  subtitle,
  scrollable,
  maxWidth,
  children,
}: Omit<BottomSheetProps, 'visible' | 'onClose'> & {
  onFinishClose: () => void;
}) {
  const { colors, typography, radius, cardShadow } = useTheme();
  const { isTablet, height } = useResponsiveLayout();
  const insets = useSafeAreaInsets();

  const closingRef = useRef(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(0);
    progress.set(withSpring(1, MOTION.springSheet));
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, [progress]);

  const animateClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    progress.set(
      withTiming(0, {
        duration: 205,
        easing: Easing.in(Easing.cubic),
      })
    );
    closeTimerRef.current = setTimeout(() => {
      onFinishClose();
    }, 210);
  }, [onFinishClose, progress]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        animateClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [animateClose]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: progress.get(),
  }));

  const sheetAnimatedStyle = useAnimatedStyle(() => {
    const p = progress.get();
    if (isTablet) {
      return {
        opacity: p,
        transform: [
          { scale: interpolate(p, [0, 1], [0.93, 1]) },
          { translateY: interpolate(p, [0, 1], [18, 0]) },
        ],
      };
    }
    return {
      opacity: interpolate(p, [0, 0.25, 1], [0.35, 1, 1]),
      transform: [{ translateY: interpolate(p, [0, 1], [100, 0]) }],
    };
  }, [isTablet]);

  const maxSheetHeight = isTablet
    ? Math.round(height * 0.86)
    : Math.min(Math.round(height * 0.92), Math.max(320, height - insets.top - 12));
  const bottomInsetPad = isTablet ? 20 : Math.max(insets.bottom, 16) + 12;

  return (
    <Modal
      visible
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
      onRequestClose={animateClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[
          styles.backdrop,
          isTablet ? styles.backdropCentered : styles.backdropBottom,
        ]}
      >
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: colors.overlay },
            backdropStyle,
          ]}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={animateClose}
            accessibilityRole="button"
            accessibilityLabel="Dismiss sheet"
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.sheet,
            cardShadow,
            isTablet
              ? {
                  width: '100%',
                  maxWidth,
                  borderRadius: radius.xl,
                  maxHeight: maxSheetHeight,
                }
              : {
                  width: '100%',
                  borderTopLeftRadius: radius.xl,
                  borderTopRightRadius: radius.xl,
                  maxHeight: maxSheetHeight,
                },
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
            sheetAnimatedStyle,
          ]}
          accessibilityViewIsModal
        >
          {!isTablet && (
            <View style={styles.handleWrapper}>
              <View
                style={[styles.handle, { backgroundColor: colors.divider }]}
              />
            </View>
          )}

          {(title || subtitle) && (
            <View
              style={[
                styles.header,
                { borderBottomColor: colors.divider },
              ]}
            >
              <View style={styles.headerText}>
                {title && (
                  <Text
                    style={[typography.h2, { color: colors.primaryText }]}
                    numberOfLines={2}
                  >
                    {title}
                  </Text>
                )}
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
              <IconButton
                icon="close"
                size="sm"
                variant="subtle"
                onPress={animateClose}
                accessibilityLabel="Close sheet"
              />
            </View>
          )}

          {scrollable ? (
            <ScrollView
              style={styles.scrollView}
              contentContainerStyle={[
                styles.body,
                { paddingBottom: bottomInsetPad },
              ]}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled
            >
              {children}
            </ScrollView>
          ) : (
            <View style={[styles.body, { paddingBottom: bottomInsetPad }]}>
              {children}
            </View>
          )}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function BottomSheet({
  visible,
  onClose,
  title,
  subtitle,
  scrollable = true,
  maxWidth = 580,
  children,
}: BottomSheetProps) {
  if (!visible) {
    return null;
  }

  return (
    <AnimatedSheetBody
      onFinishClose={onClose}
      title={title}
      subtitle={subtitle}
      scrollable={scrollable}
      maxWidth={maxWidth}
    >
      {children}
    </AnimatedSheetBody>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
  },
  backdropBottom: {
    justifyContent: 'flex-end',
  },
  backdropCentered: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  sheet: {
    borderWidth: 0,
    overflow: 'hidden',
  },
  handleWrapper: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  headerText: {
    flex: 1,
  },
  subtitle: {
    marginTop: 4,
  },
  scrollView: {
    flexShrink: 1,
    flexGrow: 0,
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
});
