import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';

import { useTheme } from '@/theme';

export type EditorialArtworkKind =
  | 'serenity'
  | 'london'
  | 'coffee'
  | 'newyork'
  | 'library'
  | 'nature';

export interface EditorialArtworkProps {
  kind: EditorialArtworkKind;
  width?: number | `${number}%`;
  height?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * 100% offline bespoke SVG editorial illustrations echoing luxury magazine
 * photography — warm ivory sunlight, sage mountains, architectural silhouettes.
 */
export const EditorialArtwork = React.memo(function EditorialArtwork({
  kind,
  width = '100%',
  height = 180,
  borderRadius = 16,
  style,
}: EditorialArtworkProps) {
  const { isDark } = useTheme();

  return (
    <View
      style={[
        {
          width,
          height,
          borderRadius,
          overflow: 'hidden',
          pointerEvents: 'none',
        },
        style,
      ]}
    >
      {kind === 'serenity' && <SerenityLakeSvg isDark={isDark} />}
      {kind === 'london' && <LondonTowerSvg isDark={isDark} />}
      {kind === 'coffee' && <CoffeeShopSvg isDark={isDark} />}
      {kind === 'newyork' && <NewYorkSkylineSvg isDark={isDark} />}
      {kind === 'library' && <LibraryStudySvg isDark={isDark} />}
      {kind === 'nature' && <NatureDawnSvg isDark={isDark} />}
    </View>
  );
});

function SerenityLakeSvg({ isDark }: { isDark: boolean }) {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice">
      <Defs>
        <LinearGradient id="skySerenity" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={isDark ? '#2B3544' : '#AFC4D8'} />
          <Stop offset="55%" stopColor={isDark ? '#3E3834' : '#EEDCC8'} />
          <Stop offset="100%" stopColor={isDark ? '#2A2522' : '#F6E8D8'} />
        </LinearGradient>
        <LinearGradient id="waterSerenity" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={isDark ? '#344150' : '#B7C8D8'} />
          <Stop offset="100%" stopColor={isDark ? '#1D252E' : '#536A7E'} />
        </LinearGradient>
      </Defs>
      <Rect width="320" height="220" fill="url(#skySerenity)" />
      {/* Morning sun */}
      <Circle cx="105" cy="68" r="24" fill="#F6DDC7" opacity={0.85} />
      <Circle cx="105" cy="68" r="14" fill="#E88B48" opacity={0.75} />
      {/* Far alpine ridge */}
      <Path
        d="M0 124 L68 78 L118 102 L192 52 L254 92 L320 68 L320 132 L0 132 Z"
        fill={isDark ? '#36414F' : '#8A9CAE'}
      />
      {/* Snow cap highlight */}
      <Path d="M192 52 L214 78 L194 74 L174 82 Z" fill="#FFFCF7" opacity={0.6} />
      {/* Mid pine ridge */}
      <Path
        d="M0 134 L54 106 L128 124 L218 96 L288 118 L320 108 L320 138 L0 138 Z"
        fill={isDark ? '#29333C' : '#596A76'}
      />
      {/* Calm mirror lake */}
      <Rect x="0" y="136" width="320" height="84" fill="url(#waterSerenity)" />
      {/* Soft mountain reflection */}
      <Path
        d="M148 136 L192 178 L236 136 Z"
        fill="#24303B"
        opacity={0.28}
      />
      {/* Wooden lakeside pier */}
      <Path d="M142 220 L166 156 L186 156 L216 220 Z" fill="#6F5642" />
      <Path d="M150 202 L206 202" stroke="#4D3A2C" strokeWidth="2.5" />
      <Path d="M156 186 L198 186" stroke="#4D3A2C" strokeWidth="2" />
      <Path d="M162 171 L191 171" stroke="#4D3A2C" strokeWidth="1.8" />
    </Svg>
  );
}

function LondonTowerSvg({ isDark }: { isDark: boolean }) {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 360 400" preserveAspectRatio="xMidYMid slice">
      <Defs>
        <LinearGradient id="londonSky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={isDark ? '#2B3646' : '#BFD1E3'} />
          <Stop offset="62%" stopColor={isDark ? '#3E332B' : '#F3DFC8'} />
          <Stop offset="100%" stopColor={isDark ? '#25211D' : '#F5F0E8'} />
        </LinearGradient>
      </Defs>
      <Rect width="360" height="400" fill="url(#londonSky)" />
      {/* Warm Editorial Sun Halo */}
      <Circle cx="256" cy="108" r="46" fill="#E88B48" opacity={0.18} />
      <Circle cx="256" cy="108" r="24" fill="#E88B48" opacity={0.72} />
      {/* Soft clouds */}
      <Path
        d="M42 138 Q68 118 102 128 Q128 118 152 138 Z"
        fill="#FFFCF7"
        opacity={isDark ? 0.14 : 0.72}
      />
      {/* Parliament palace silhouettes */}
      <Path
        d="M24 400 V294 L68 274 L112 294 V400 Z"
        fill={isDark ? '#342D27' : '#D5BFA6'}
      />
      <Path
        d="M244 400 V272 L292 248 L338 272 V400 Z"
        fill={isDark ? '#342D27' : '#D5BFA6'}
      />
      {/* Big Ben Spire & Clock Tower */}
      <Path d="M180 54 L204 134 H156 Z" fill={isDark ? '#4F4236' : '#A68867'} />
      <Rect x="148" y="134" width="64" height="24" rx="2" fill={isDark ? '#635344' : '#C7A987'} />
      <Rect x="140" y="158" width="80" height="80" rx="4" fill={isDark ? '#6B5A49' : '#D4B796'} />
      <Rect x="145" y="238" width="70" height="162" fill={isDark ? '#544639' : '#BA9C7B'} />
      {/* Clock Dial */}
      <Circle cx="180" cy="198" r="26" fill="#FFFCF7" stroke="#24221F" strokeWidth="3" />
      <Path d="M180 198 V181 M180 198 L194 203" stroke="#24221F" strokeWidth="2.6" strokeLinecap="round" />
      <Circle cx="180" cy="198" r="3.2" fill="#E88B48" />
      {/* Tower fluting */}
      <Rect x="157" y="252" width="5" height="132" rx="2" fill={isDark ? '#3E342B' : '#A38666'} />
      <Rect x="177" y="252" width="6" height="132" rx="2" fill={isDark ? '#3E342B' : '#A38666'} />
      <Rect x="198" y="252" width="5" height="132" rx="2" fill={isDark ? '#3E342B' : '#A38666'} />
    </Svg>
  );
}

function CoffeeShopSvg({ isDark }: { isDark: boolean }) {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice">
      <Defs>
        <LinearGradient id="cafeBg" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor={isDark ? '#352A22' : '#F3DFC8'} />
          <Stop offset="100%" stopColor={isDark ? '#241E1A' : '#E7C9A9'} />
        </LinearGradient>
      </Defs>
      <Rect width="320" height="200" fill="url(#cafeBg)" />
      {/* Warm window light */}
      <Path d="M0 0 L150 0 L95 200 L0 200 Z" fill="#FFFCF7" opacity={isDark ? 0.06 : 0.35} />
      {/* Table surface */}
      <Rect x="0" y="142" width="320" height="58" fill={isDark ? '#3E3027' : '#C6A484'} />
      {/* Ceramic Coffee Cup */}
      <Path d="M126 112 H194 L186 154 H134 Z" fill="#FFFCF7" />
      <Path
        d="M192 120 C210 120 210 144 190 144"
        stroke="#FFFCF7"
        strokeWidth="6"
        fill="none"
      />
      <Rect x="116" y="154" width="88" height="8" rx="4" fill="#E6DED3" />
      {/* Rising Steam Ribbons */}
      <Path
        d="M148 98 Q142 84 150 72 Q158 60 150 48"
        stroke="#E88B48"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
        opacity={0.75}
      />
      <Path
        d="M170 98 Q164 82 172 70 Q180 58 172 44"
        stroke="#E88B48"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
        opacity={0.55}
      />
    </Svg>
  );
}

function NewYorkSkylineSvg({ isDark }: { isDark: boolean }) {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice">
      <Defs>
        <LinearGradient id="nySky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={isDark ? '#212C3C' : '#96B2CF'} />
          <Stop offset="65%" stopColor={isDark ? '#3B2F2A' : '#EFC8A5'} />
          <Stop offset="100%" stopColor={isDark ? '#28221E' : '#F4DFC8'} />
        </LinearGradient>
      </Defs>
      <Rect width="320" height="200" fill="url(#nySky)" />
      <Circle cx="240" cy="64" r="22" fill="#E88B48" opacity={0.75} />
      {/* Skyline towers */}
      <Rect x="24" y="102" width="32" height="98" fill={isDark ? '#2B3442' : '#58697B'} />
      <Rect x="64" y="84" width="28" height="116" fill={isDark ? '#343E4D' : '#6A7C8E'} />
      {/* Empire State centerpiece */}
      <Path d="M144 26 L147 52 H141 Z" fill={isDark ? '#515D6E' : '#435364'} />
      <Rect x="134" y="52" width="20" height="18" fill={isDark ? '#515D6E' : '#435364'} />
      <Rect x="124" y="70" width="40" height="130" fill={isDark ? '#3F4B5B' : '#4E6073'} />
      <Rect x="174" y="96" width="34" height="104" fill={isDark ? '#2D3745' : '#637587'} />
      <Rect x="218" y="114" width="42" height="86" fill={isDark ? '#262E3A' : '#526375'} />
      <Rect x="268" y="90" width="32" height="110" fill={isDark ? '#333C4B' : '#6B7C8E'} />
    </Svg>
  );
}

function LibraryStudySvg({ isDark }: { isDark: boolean }) {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice">
      <Rect width="320" height="200" fill={isDark ? '#2B2520' : '#EAE0D2'} />
      {/* Bookshelf volumes */}
      <Rect x="32" y="54" width="26" height="104" rx="4" fill="#65856A" />
      <Rect x="64" y="42" width="30" height="116" rx="4" fill="#E88B48" />
      <Rect x="100" y="64" width="24" height="94" rx="4" fill="#465768" />
      <Rect x="130" y="48" width="28" height="110" rx="4" fill="#A67B5B" />
      <Rect x="166" y="60" width="24" height="98" rx="4" fill="#24221F" />
      <Rect x="196" y="40" width="32" height="118" rx="4" fill="#C98A3C" />
      <Rect x="236" y="58" width="26" height="100" rx="4" fill="#65856A" />
      <Rect x="18" y="158" width="284" height="12" rx="4" fill={isDark ? '#43382E' : '#BFA88E'} />
    </Svg>
  );
}

function NatureDawnSvg({ isDark }: { isDark: boolean }) {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice">
      <Defs>
        <LinearGradient id="dawnSky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={isDark ? '#27312B' : '#D5E2D6'} />
          <Stop offset="100%" stopColor={isDark ? '#1E231F' : '#F3E7D7'} />
        </LinearGradient>
      </Defs>
      <Rect width="320" height="200" fill="url(#dawnSky)" />
      <Circle cx="236" cy="58" r="24" fill="#E88B48" opacity={0.65} />
      <Path d="M0 144 Q90 92 180 130 Q255 158 320 112 V200 H0 Z" fill="#65856A" opacity={0.7} />
      <Path d="M0 162 Q120 120 240 156 Q285 168 320 148 V200 H0 Z" fill="#4B6650" />
    </Svg>
  );
}
