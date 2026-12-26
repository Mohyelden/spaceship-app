import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

/** [light, base, deep, edge, rim] of every candy colour */
export const TONES = {
  sun: ['#FFE66B', '#FFC629', '#FF9F0A', '#B85C00', '#FFF3B0'],
  mint: ['#7DF58E', '#2BD466', '#0FAE55', '#06703A', '#C9FFD2'],
  grape: ['#B98BFF', '#8B4DFF', '#6A2BE8', '#3F0FA6', '#DEC8FF'],
  sea: ['#7FE3FF', '#25B4FF', '#0B84F0', '#0750A6', '#CFF3FF'],
  coral: ['#FF9AA5', '#FF4D67', '#E32650', '#8F0E31', '#FFD0D6'],
  pink: ['#FFA8E0', '#FF5DBE', '#E0329A', '#8F1462', '#FFD6F1'],
  peach: ['#FFC48A', '#FF9331', '#F26A12', '#9A3A00', '#FFE2C4'],
  white: ['#FFFFFF', '#F3F4FF', '#D9DEFF', '#8C95D8', '#FFFFFF'],
  slate: ['#5E6CC4', '#414C9E', '#2F3780', '#1A1F52', '#8E9BEB'],
} as const;
export type GlossTone = keyof typeof TONES;

type Props = {
  tone?: GlossTone;
  radius?: number;
  /** height of the 3D edge under the face */
  depth?: number;
  pressed?: boolean;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  faceStyle?: StyleProp<ViewStyle>;
};

/** Glossy candy block: gradient face, light on top, thick 3D edge below. Everything tappable is made of it. */
export function Gloss({ tone = 'grape', radius = 18, depth = 6, pressed, children, style, faceStyle }: Props) {
  const [light, base, deep, edge, rim] = TONES[tone];
  const fixed = StyleSheet.flatten(style)?.height !== undefined;
  const down = pressed ? depth - 2 : 0;
  return (
    <View style={[{ borderRadius: radius, backgroundColor: edge, paddingTop: down, paddingBottom: depth - down }, styles.shadow, style]}>
      <LinearGradient colors={[light, base, deep]} locations={[0, 0.45, 1]} style={[styles.face, fixed && styles.fill, { borderRadius: radius, borderColor: rim }, faceStyle]}>
        <LinearGradient colors={['rgba(255,255,255,0.62)', 'rgba(255,255,255,0.06)']} style={[styles.shine, { borderRadius: Math.max(6, radius - 5) }]} />
        {children}
      </LinearGradient>
    </View>
  );
}

/** Metal-framed glass panel (HUDs, boards, menus) */
export function Panel({ children, style, bodyStyle, light, glow = '#4FD8FF' }: { children: ReactNode; style?: StyleProp<ViewStyle>; bodyStyle?: StyleProp<ViewStyle>; light?: boolean; glow?: string }) {
  return (
    <View style={[styles.panelOuter, styles.shadow, style]}>
      <LinearGradient colors={['#C3CEFF', '#7383DA', '#4853A8']} style={styles.panelFrame}>
        <View style={[styles.panelGlow, { borderColor: glow, backgroundColor: light ? '#F4F7FF' : '#111748' }]}>
          <LinearGradient
            colors={light ? ['#FFFFFF', '#E6EEFF'] : ['rgba(70,88,200,0.55)', 'rgba(12,16,56,0.2)']}
            style={StyleSheet.absoluteFill}
          />
          <View style={bodyStyle}>{children}</View>
        </View>
      </LinearGradient>
      {(['tl', 'tr', 'bl', 'br'] as const).map((k) => (
        <View key={k} pointerEvents="none" style={[styles.bolt, styles[k]]}>
          <View style={styles.boltDot} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: { shadowColor: '#070320', shadowOpacity: 0.45, shadowRadius: 9, shadowOffset: { width: 0, height: 6 }, elevation: 6 },
  face: { borderWidth: 2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  // only inside a block of fixed height: on phones a growing face in an auto-height block fills the whole screen
  fill: { flexGrow: 1 },
  shine: { position: 'absolute', top: 2, left: 4, right: 4, height: '42%', pointerEvents: 'none' },
  panelOuter: { borderRadius: 26, backgroundColor: '#262C6B', paddingBottom: 5 },
  panelFrame: { borderRadius: 26, padding: 7 },
  panelGlow: { borderRadius: 20, borderWidth: 2.5, overflow: 'hidden' },
  bolt: { position: 'absolute', width: 12, height: 12, borderRadius: 6, backgroundColor: '#E9EDFF', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#5A66B8' },
  boltDot: { width: 6, height: 1.5, backgroundColor: '#5A66B8', transform: [{ rotate: '35deg' }] },
  tl: { top: 5, left: 5 },
  tr: { top: 5, right: 5 },
  bl: { bottom: 10, left: 5 },
  br: { bottom: 10, right: 5 },
});
