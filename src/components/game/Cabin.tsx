import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { type ReactNode, useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { fonts } from '@/src/theme/typography';
import { Icon } from '../ui/Icon';
import { LiveSky } from '../ui/SpaceBackground';

/** One of the four computer screens on the console */
export type CabinScreen = {
  /** off: dark · active: the step being played · done: lit with its result · green: engine repaired */
  state: 'off' | 'active' | 'done' | 'green';
  lines?: string[];
};

const TAGS = ['1 اقسم ÷', '2 اضرب ×', '3 اطرح −', '4 نزّل ↓'];

/* The 3D cockpit (art-studio/scenes.js → cabin) is 860 wide: arch 190 · pillars (stretch) · console 460.
 * centre, size and tilt of the signs / monitors inside the console picture (its top is design y = 290) */
const ART_W = 860;
const TOP_H = 190;
const DESK_H = 460;
const TAG_AT = [[168, 76, -7], [343, 56, -2], [517, 56, 2], [692, 76, 7]];
const SCREEN_AT = [[176, 224, -6], [346, 202, -2], [514, 202, 2], [684, 224, 6]];
const GLASS: Record<CabinScreen['state'], [string, string]> = {
  off: ['rgba(20,40,90,0)', 'rgba(20,40,90,0)'],
  active: ['#5FE0FF', '#0A84E8'],
  done: ['#3B62C4', '#1B2E78'],
  green: ['#8DFB9A', '#12A650'],
};

/** Live space window + 3D console with the four computers اقسم / اضرب / اطرح / نزّل */
export function Cabin({ screens, children, tight, onBoard }: { screens: CabinScreen[]; children: ReactNode; /** short phones: lower arch */ tight?: boolean; onBoard?: (bottom: number) => void }) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const k = size.w / ART_W;
  const pulse = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    const l = Animated.loop(Animated.sequence([Animated.timing(pulse, { toValue: 1, duration: 650, useNativeDriver: true }), Animated.timing(pulse, { toValue: 0, duration: 650, useNativeDriver: true })]));
    l.start();
    return () => l.stop();
  }, [pulse]);
  const box = ([cx, cy, deg]: number[], bw: number, bh: number) =>
    ({ position: 'absolute', left: (cx - bw / 2) * k, top: (cy - bh / 2) * k, width: bw * k, height: bh * k, transform: [{ rotate: `${deg}deg` }] }) as const;

  return (
    <View onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })} style={{ overflow: 'hidden' }}>
      <LiveSky key={Math.round(size.w / 40)} kind="cabin" w={size.w} h={size.h} />
      <View style={{ minHeight: 330 * k, paddingTop: (tight ? 74 : 108) * k, alignItems: 'center', justifyContent: 'center', paddingBottom: 4 }}>
        <Image source={require('../../../assets/art/cabin-top.webp')} style={[styles.art, { height: TOP_H * k }]} contentFit="fill" />
        <Image source={require('../../../assets/art/cabin-mid.webp')} style={[styles.art, { top: TOP_H * k - 0.5, bottom: -1 }]} contentFit="fill" />
        <LinearGradient
          onLayout={(e) => onBoard?.(e.nativeEvent.layout.y + e.nativeEvent.layout.height)}
          colors={['rgba(26,40,120,0.96)', 'rgba(6,12,52,0.97)']} style={[styles.board, { maxWidth: size.w ? 738 * k : undefined }]}>
          <View pointerEvents="none" style={styles.boardShine} />
          {children}
        </LinearGradient>
      </View>
      {k > 0 ? (
        <View style={{ height: DESK_H * k }}>
          <Image source={require('../../../assets/art/cabin-desk.webp')} style={[styles.art, { top: 0, bottom: 0 }]} contentFit="fill" />
          {screens.map((s, i) => {
            const longest = Math.max(1, ...(s.lines ?? []).map((l) => l.length));
            const fs = Math.min(40, 205 / longest);
            return (
              <View key={TAGS[i]} style={[box(SCREEN_AT[i], 124, 164), styles.screen]}>
                <LinearGradient colors={GLASS[s.state]} style={StyleSheet.absoluteFill} />
                {s.state === 'active' ? (
                  <Animated.Text allowFontScaling={false} style={[styles.line, { fontSize: 92 * k, lineHeight: 128 * k, transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.1] }) }] }]}>؟</Animated.Text>
                ) : s.state === 'green' ? (
                  <Icon name="checkWhite" size={92 * k} />
                ) : (
                  (s.lines ?? []).map((l) => (
                    <Text key={l} style={[styles.line, { fontSize: fs * k, lineHeight: fs * 1.5 * k }]} numberOfLines={1}>
                      {l}
                    </Text>
                  ))
                )}
                {s.state !== 'off' ? <View style={styles.glare} /> : null}
              </View>
            );
          })}
          {screens.map((s, i) =>
            s.state === 'active' ? <Animated.View key={`r${i}`} pointerEvents="none" style={[box(SCREEN_AT[i], 146, 188), styles.halo, { opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }) }]} /> : null
          )}
          {TAGS.map((t, i) => (
            <View key={t} style={[box(TAG_AT[i], 148, 62), styles.tag, screens[i].state === 'active' && styles.tagOn]}>
              <Text style={[styles.tagText, { fontSize: 35 * k, lineHeight: 54 * k }]} numberOfLines={1}>
                {t}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  art: { position: 'absolute', left: 0, right: 0, top: 0 },
  board: { paddingVertical: 8, paddingLeft: 4, paddingRight: 18, borderRadius: 18, borderWidth: 3, borderColor: '#6FE7FF', shadowColor: '#2FD0FF', shadowOpacity: 0.8, shadowRadius: 14, shadowOffset: { width: 0, height: 0 } },
  boardShine: { position: 'absolute', top: 4, left: 10, right: 10, height: 5, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.22)' },
  screen: { borderRadius: 6, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  glare: { position: 'absolute', top: -20, left: -14, width: 26, height: 160, backgroundColor: 'rgba(255,255,255,0.16)', transform: [{ rotate: '24deg' }] },
  halo: { borderRadius: 11, borderWidth: 4, borderColor: '#FFE66B' },
  line: { fontFamily: fonts.black, color: '#FFFFFF', textAlign: 'center' },
  tag: { alignItems: 'center', justifyContent: 'center', borderRadius: 7 },
  tagOn: { backgroundColor: '#FFF27A' },
  tagText: { fontFamily: fonts.black, color: '#3A1A00', textAlign: 'center', writingDirection: 'rtl' },
});
