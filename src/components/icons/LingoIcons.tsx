import React from 'react';
import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';

export type IconName =
  | 'home'
  | 'vocabulary'
  | 'listening'
  | 'review'
  | 'progress'
  | 'settings'
  | 'search'
  | 'close'
  | 'plus'
  | 'check'
  | 'chevronRight'
  | 'chevronLeft'
  | 'arrowRight'
  | 'volume'
  | 'play'
  | 'pause'
  | 'rewind10'
  | 'forward10'
  | 'skipBack'
  | 'skipForward'
  | 'heart'
  | 'heartFilled'
  | 'bookmark'
  | 'bookmarkFilled'
  | 'flame'
  | 'sparkles'
  | 'clock'
  | 'bookOpen'
  | 'layers'
  | 'fileAudio'
  | 'edit'
  | 'trash'
  | 'bell'
  | 'sun'
  | 'moon'
  | 'sliders'
  | 'download'
  | 'upload'
  | 'note'
  | 'info';

export interface LingoIconProps {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

/**
 * Cohesive Apple SF-Symbols / Phosphor-inspired rounded duotone icon set.
 * Designed specifically for Lingo — crisp optical weight, warm duotone fills,
 * and zero generic AI sparkle cliches.
 */
export const LingoIcon = React.memo(function LingoIcon({
  name,
  size = 20,
  color = '#191714',
  strokeWidth = 1.9,
}: LingoIconProps) {
  const strokeProps = {
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };

  const duotoneFill = {
    fill: color,
    fillOpacity: 0.14,
  };

  switch (name) {
    case 'home':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path
            d="M4.2 10.6L11.2 4.4a1.2 1.2 0 0 1 1.6 0l7 6.2c.45.4.7.97.7 1.57v6.63a2 2 0 0 1-2 2H5.5a2 2 0 0 1-2-2v-6.63c0-.6.25-1.17.7-1.57z"
            {...duotoneFill}
            {...strokeProps}
            fill={color}
            fillOpacity={0.14}
          />
          <Path
            d="M9.5 20.8v-5.3a2.5 2.5 0 0 1 5 0v5.3"
            {...strokeProps}
          />
        </Svg>
      );

    case 'vocabulary':
    case 'bookOpen':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          {/* Bound Editorial Dictionary with Spine & Ribbon */}
          <Rect
            x="4.5"
            y="3.5"
            width="15"
            height="17"
            rx="3"
            {...strokeProps}
            fill={color}
            fillOpacity={0.14}
          />
          <Line x1="8.5" y1="3.5" x2="8.5" y2="20.5" {...strokeProps} />
          <Line x1="11.5" y1="8.5" x2="16" y2="8.5" {...strokeProps} />
          <Line x1="11.5" y1="12" x2="15" y2="12" {...strokeProps} />
        </Svg>
      );

    case 'listening':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M4.5 14v-2a7.5 7.5 0 0 1 15 0v2" {...strokeProps} />
          <Rect
            x="3.5"
            y="13.5"
            width="4"
            height="6.2"
            rx="2"
            {...strokeProps}
            fill={color}
            fillOpacity={0.18}
          />
          <Rect
            x="16.5"
            y="13.5"
            width="4"
            height="6.2"
            rx="2"
            {...strokeProps}
            fill={color}
            fillOpacity={0.18}
          />
        </Svg>
      );

    case 'review':
    case 'layers':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          {/* Twin Editorial Flashcards */}
          <Path
            d="M8 6.5V5.4A2.4 2.4 0 0 1 10.4 3h8.2A2.4 2.4 0 0 1 21 5.4v10.2a2.4 2.4 0 0 1-2.4 2.4h-1.1"
            {...strokeProps}
          />
          <Rect
            x="3.5"
            y="6.5"
            width="13.5"
            height="14.5"
            rx="2.6"
            {...strokeProps}
            fill={color}
            fillOpacity={0.14}
          />
          <Line x1="7" y1="11.5" x2="13.5" y2="11.5" {...strokeProps} />
          <Line x1="7" y1="15.2" x2="11" y2="15.2" {...strokeProps} />
        </Svg>
      );

    case 'progress':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          {/* Apple Health-inspired Rounded Capsule Bars */}
          <Rect
            x="4"
            y="13"
            width="4.2"
            height="7.5"
            rx="2.1"
            {...strokeProps}
            fill={color}
            fillOpacity={0.15}
          />
          <Rect
            x="9.9"
            y="8.5"
            width="4.2"
            height="12"
            rx="2.1"
            {...strokeProps}
            fill={color}
            fillOpacity={0.15}
          />
          <Rect
            x="15.8"
            y="4"
            width="4.2"
            height="16.5"
            rx="2.1"
            {...strokeProps}
            fill={color}
            fillOpacity={0.28}
          />
        </Svg>
      );

    case 'settings':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          {/* Refined Minimal Rounded Nut-Gear */}
          <Path
            d="M10.4 3.5h3.2l.8 2.3a6.5 6.5 0 0 1 1.8 1l2.3-.7 1.6 2.8-1.6 1.8c.1.4.2.8.2 1.3s-.1.9-.2 1.3l1.6 1.8-1.6 2.8-2.3-.7a6.5 6.5 0 0 1-1.8 1l-.8 2.3h-3.2l-.8-2.3a6.5 6.5 0 0 1-1.8-1l-2.3.7-1.6-2.8 1.6-1.8a6.2 6.2 0 0 1 0-2.6L3.9 8.9l1.6-2.8 2.3.7a6.5 6.5 0 0 1 1.8-1l.8-2.3z"
            {...strokeProps}
            fill={color}
            fillOpacity={0.12}
          />
          <Circle cx="12" cy="12" r="2.8" {...strokeProps} />
        </Svg>
      );

    case 'search':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle
            cx="10.8"
            cy="10.8"
            r="6.8"
            {...strokeProps}
            fill={color}
            fillOpacity={0.1}
          />
          <Line x1="16" y1="16" x2="20.5" y2="20.5" {...strokeProps} />
        </Svg>
      );

    case 'close':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Line x1="6.5" y1="6.5" x2="17.5" y2="17.5" {...strokeProps} />
          <Line x1="17.5" y1="6.5" x2="6.5" y2="17.5" {...strokeProps} />
        </Svg>
      );

    case 'plus':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Line x1="12" y1="5" x2="12" y2="19" {...strokeProps} />
          <Line x1="5" y1="12" x2="19" y2="12" {...strokeProps} />
        </Svg>
      );

    case 'check':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle
            cx="12"
            cy="12"
            r="8.5"
            {...strokeProps}
            fill={color}
            fillOpacity={0.12}
          />
          <Polyline points="8.5 12.2 10.8 14.6 15.8 9.6" {...strokeProps} />
        </Svg>
      );

    case 'chevronRight':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Polyline points="9.5 6.5 15 12 9.5 17.5" {...strokeProps} />
        </Svg>
      );

    case 'chevronLeft':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Polyline points="14.5 6.5 9 12 14.5 17.5" {...strokeProps} />
        </Svg>
      );

    case 'arrowRight':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Line x1="5" y1="12" x2="18.5" y2="12" {...strokeProps} />
          <Polyline points="13 6.5 18.5 12 13 17.5" {...strokeProps} />
        </Svg>
      );

    case 'volume':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path
            d="M11 5.5L6.5 9.2H4a1.5 1.5 0 0 0-1.5 1.5v2.6A1.5 1.5 0 0 0 4 14.8h2.5l4.5 3.7V5.5z"
            {...strokeProps}
            fill={color}
            fillOpacity={0.16}
          />
          <Path d="M15.2 9a4.4 4.4 0 0 1 0 6" {...strokeProps} />
          <Path d="M18.2 6.5a8 8 0 0 1 0 11" {...strokeProps} />
        </Svg>
      );

    case 'play':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path
            d="M7.8 5.6L18.4 12L7.8 18.4V5.6Z"
            fill={color}
            stroke={color}
            strokeWidth={1.4}
            strokeLinejoin="round"
          />
        </Svg>
      );

    case 'pause':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Rect x="6.5" y="5" width="3.8" height="14" rx="1.6" fill={color} />
          <Rect x="13.7" y="5" width="3.8" height="14" rx="1.6" fill={color} />
        </Svg>
      );

    case 'rewind10':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M11 6L7.5 3.5L11 1" {...strokeProps} />
          <Path d="M8 3.6A8.5 8.5 0 1 0 20.5 12" {...strokeProps} />
          <Path d="M9.5 14.5v-5l-1.3 1" {...strokeProps} />
          <Rect x="12.5" y="9.5" width="3.4" height="5" rx="1.6" {...strokeProps} />
        </Svg>
      );

    case 'forward10':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M13 6L16.5 3.5L13 1" {...strokeProps} />
          <Path d="M16 3.6A8.5 8.5 0 1 1 3.5 12" {...strokeProps} />
          <Path d="M9.5 14.5v-5l-1.3 1" {...strokeProps} />
          <Rect x="12.5" y="9.5" width="3.4" height="5" rx="1.6" {...strokeProps} />
        </Svg>
      );

    case 'skipBack':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M18 18L9 12l9-6v12z" {...strokeProps} fill={color} fillOpacity={0.16} />
          <Line x1="6" y1="6" x2="6" y2="18" {...strokeProps} />
        </Svg>
      );

    case 'skipForward':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M6 18l9-6-9-6v12z" {...strokeProps} fill={color} fillOpacity={0.16} />
          <Line x1="18" y1="6" x2="18" y2="18" {...strokeProps} />
        </Svg>
      );

    case 'heart':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path
            d="M12 20.2l-1.4-1.28C5.5 14.3 2.8 11.8 2.8 8.6 2.8 6.1 4.75 4.2 7.2 4.2c1.5 0 2.95.72 3.85 1.85L12 7.1l.95-1.05A4.9 4.9 0 0 1 16.8 4.2c2.45 0 4.4 1.9 4.4 4.4 0 3.2-2.7 5.7-7.8 10.32L12 20.2z"
            {...strokeProps}
          />
        </Svg>
      );

    case 'heartFilled':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path
            d="M12 20.2l-1.4-1.28C5.5 14.3 2.8 11.8 2.8 8.6 2.8 6.1 4.75 4.2 7.2 4.2c1.5 0 2.95.72 3.85 1.85L12 7.1l.95-1.05A4.9 4.9 0 0 1 16.8 4.2c2.45 0 4.4 1.9 4.4 4.4 0 3.2-2.7 5.7-7.8 10.32L12 20.2z"
            fill={color}
            stroke={color}
            strokeWidth={1.5}
          />
        </Svg>
      );

    case 'bookmark':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path
            d="M6.5 5A2 2 0 0 1 8.5 3h7a2 2 0 0 1 2 2v15.5L12 16.8l-5.5 3.7V5z"
            {...strokeProps}
          />
        </Svg>
      );

    case 'bookmarkFilled':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path
            d="M6.5 5A2 2 0 0 1 8.5 3h7a2 2 0 0 1 2 2v15.5L12 16.8l-5.5 3.7V5z"
            fill={color}
            stroke={color}
            strokeWidth={1.5}
          />
        </Svg>
      );

    case 'flame':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path
            d="M12.3 3.2c.4 3-2 4.5-2.6 6.4-.4 1.3.3 2.7 1.4 3.2-.2-1.3.6-2.5 1.8-3.2 1.3 1.1 3.3 2.9 3.3 5.8a5.2 5.2 0 1 1-10.4 0c0-3 2.1-5.4 4-7.4 1-1.1 2-2.7 2.5-4.8z"
            {...strokeProps}
            fill={color}
            fillOpacity={0.18}
          />
        </Svg>
      );

    case 'sparkles':
      // Replaced generic AI 4-point sparkle with crisp Editorial 2x2 Quiz Tiles!
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Rect
            x="4"
            y="4"
            width="6.8"
            height="6.8"
            rx="2"
            {...strokeProps}
            fill={color}
            fillOpacity={0.18}
          />
          <Rect x="13.2" y="4" width="6.8" height="6.8" rx="2" {...strokeProps} />
          <Rect x="4" y="13.2" width="6.8" height="6.8" rx="2" {...strokeProps} />
          <Rect
            x="13.2"
            y="13.2"
            width="6.8"
            height="6.8"
            rx="2"
            {...strokeProps}
            fill={color}
            fillOpacity={0.18}
          />
        </Svg>
      );

    case 'clock':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle
            cx="12"
            cy="12"
            r="8.5"
            {...strokeProps}
            fill={color}
            fillOpacity={0.12}
          />
          <Polyline points="12 7.5 12 12 15.2 13.8" {...strokeProps} />
        </Svg>
      );

    case 'fileAudio':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path
            d="M14 3.5H7.2A2.2 2.2 0 0 0 5 5.7v12.6a2.2 2.2 0 0 0 2.2 2.2h9.6a2.2 2.2 0 0 0 2.2-2.2V8.5l-5-5z"
            {...strokeProps}
            fill={color}
            fillOpacity={0.12}
          />
          <Polyline points="14 3.5 14 8.5 19 8.5" {...strokeProps} />
          <Path d="M12 16v-4l3-.8" {...strokeProps} />
          <Circle cx="10.5" cy="16" r="1.4" fill={color} />
        </Svg>
      );

    case 'edit':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path
            d="M14.2 5.2l4.6 4.6-9.4 9.4H4.8v-4.6l9.4-9.4z"
            {...strokeProps}
            fill={color}
            fillOpacity={0.15}
          />
          <Line x1="12" y1="7.4" x2="16.6" y2="12" {...strokeProps} />
        </Svg>
      );

    case 'trash':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Line x1="4.5" y1="7" x2="19.5" y2="7" {...strokeProps} />
          <Path d="M9.2 7V4.8A1.3 1.3 0 0 1 10.5 3.5h3a1.3 1.3 0 0 1 1.3 1.3V7" {...strokeProps} />
          <Path
            d="M6.8 7l.9 11.8A2 2 0 0 0 9.7 20.5h4.6a2 2 0 0 0 2-1.7L17.2 7"
            {...strokeProps}
            fill={color}
            fillOpacity={0.14}
          />
        </Svg>
      );

    case 'bell':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path
            d="M6.2 9.4a5.8 5.8 0 1 1 11.6 0c0 5 1.9 6.6 1.9 6.6H4.3s1.9-1.6 1.9-6.6z"
            {...strokeProps}
            fill={color}
            fillOpacity={0.14}
          />
          <Path d="M10 19.2a2 2 0 0 0 4 0" {...strokeProps} />
        </Svg>
      );

    case 'sun':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle
            cx="12"
            cy="12"
            r="4.2"
            {...strokeProps}
            fill={color}
            fillOpacity={0.2}
          />
          <Line x1="12" y1="3" x2="12" y2="5" {...strokeProps} />
          <Line x1="12" y1="19" x2="12" y2="21" {...strokeProps} />
          <Line x1="3" y1="12" x2="5" y2="12" {...strokeProps} />
          <Line x1="19" y1="12" x2="21" y2="12" {...strokeProps} />
          <Line x1="5.6" y1="5.6" x2="7.1" y2="7.1" {...strokeProps} />
          <Line x1="16.9" y1="16.9" x2="18.4" y2="18.4" {...strokeProps} />
          <Line x1="18.4" y1="5.6" x2="16.9" y2="7.1" {...strokeProps} />
          <Line x1="7.1" y1="16.9" x2="5.6" y2="18.4" {...strokeProps} />
        </Svg>
      );

    case 'moon':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path
            d="M19.8 14.6A8 8 0 1 1 9.4 4.2a6.4 6.4 0 0 0 10.4 10.4z"
            {...strokeProps}
            fill={color}
            fillOpacity={0.18}
          />
        </Svg>
      );

    case 'sliders':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Line x1="4" y1="7" x2="20" y2="7" {...strokeProps} />
          <Circle cx="9" cy="7" r="2.1" fill={color} />
          <Line x1="4" y1="12" x2="20" y2="12" {...strokeProps} />
          <Circle cx="15" cy="12" r="2.1" fill={color} />
          <Line x1="4" y1="17" x2="20" y2="17" {...strokeProps} />
          <Circle cx="10" cy="17" r="2.1" fill={color} />
        </Svg>
      );

    case 'download':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M12 4.5v10.5" {...strokeProps} />
          <Polyline points="8 11 12 15 16 11" {...strokeProps} />
          <Path d="M4.5 19.2h15" {...strokeProps} />
        </Svg>
      );

    case 'upload':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M12 15V4.5" {...strokeProps} />
          <Polyline points="8 8.5 12 4.5 16 8.5" {...strokeProps} />
          <Path d="M4.5 19.2h15" {...strokeProps} />
        </Svg>
      );

    case 'note':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Rect
            x="4.5"
            y="3.5"
            width="15"
            height="17"
            rx="2.6"
            {...strokeProps}
            fill={color}
            fillOpacity={0.12}
          />
          <Line x1="8.5" y1="8.5" x2="15.5" y2="8.5" {...strokeProps} />
          <Line x1="8.5" y1="12.5" x2="15.5" y2="12.5" {...strokeProps} />
          <Line x1="8.5" y1="16.5" x2="12.5" y2="16.5" {...strokeProps} />
        </Svg>
      );

    case 'info':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle
            cx="12"
            cy="12"
            r="8.5"
            {...strokeProps}
            fill={color}
            fillOpacity={0.12}
          />
          <Line x1="12" y1="11" x2="12" y2="16" {...strokeProps} />
          <Circle cx="12" cy="8" r="1" fill={color} />
        </Svg>
      );
  }
});
