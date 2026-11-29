import * as Speech from 'expo-speech';

import type { EnglishAccent } from '@/types';

export interface SpeakOptions {
  accent?: EnglishAccent;
  rate?: number;
  onStart?: () => void;
  onDone?: () => void;
  onError?: () => void;
}

export function stopSpeech(): void {
  try {
    Speech.stop();
  } catch {
    // Ignore stop errors on platforms without active TTS
  }
}

export function speakEnglish(text: string, options: SpeakOptions = {}): void {
  const cleaned = text.trim();
  if (!cleaned) return;

  const {
    accent = 'en-US',
    rate = 0.95,
    onStart,
    onDone,
    onError,
  } = options;

  try {
    Speech.stop();
    Speech.speak(cleaned, {
      language: accent,
      rate: Math.max(0.5, Math.min(2.0, rate)),
      pitch: 1.0,
      onStart,
      onDone,
      onStopped: onDone,
      onError: () => {
        onError?.();
        onDone?.();
      },
    });
  } catch {
    onError?.();
    onDone?.();
  }
}
