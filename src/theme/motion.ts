import { Easing } from 'react-native-reanimated';

/**
 * Editorial Modern Academic Motion System
 * Inspired by iOS/iPadOS tactile spring dynamics — refined, restrained, crisp.
 */
export const MOTION = {
  springSnappy: {
    damping: 20,
    stiffness: 380,
    mass: 0.75,
  },
  springGentle: {
    damping: 22,
    stiffness: 220,
    mass: 0.9,
  },
  springPlayful: {
    damping: 13,
    stiffness: 300,
    mass: 0.7,
  },
  springSheet: {
    damping: 26,
    stiffness: 290,
    mass: 0.85,
  },
  easingEditorial: Easing.bezier(0.22, 1, 0.36, 1),
  easingExit: Easing.bezier(0.4, 0, 1, 1),
  durationFast: 140,
  durationNormal: 210,
  durationSlow: 260,
  staggerStep: 22,
} as const;
