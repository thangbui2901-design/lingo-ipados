import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

export interface AppHaptics {
  selection: () => void;
  lightImpact: () => void;
  mediumImpact: () => void;
  success: () => void;
  warning: () => void;
  error: () => void;
}

/**
 * Zero-allocation static singleton so every button, card, and tab item reuses
 * identical stable function identities without creating per-render hooks.
 */
const APP_HAPTICS: AppHaptics = {
  selection: () => {
    if (Platform.OS === 'web') return;
    Haptics.selectionAsync().catch(() => undefined);
  },
  lightImpact: () => {
    if (Platform.OS === 'web') return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
  },
  mediumImpact: () => {
    if (Platform.OS === 'web') return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
  },
  success: () => {
    if (Platform.OS === 'web') return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => undefined
    );
  },
  warning: () => {
    if (Platform.OS === 'web') return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
      () => undefined
    );
  },
  error: () => {
    if (Platform.OS === 'web') return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
      () => undefined
    );
  },
};

export function useAppHaptics(): AppHaptics {
  return APP_HAPTICS;
}
