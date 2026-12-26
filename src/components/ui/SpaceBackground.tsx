import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { memo, type ReactNode, useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { colors } from '@/src/theme/colors';

const BG = {
  space: require('../../../assets/art/sky-main.webp'),
  cabin: require('../../../assets/art/sky-cabin.webp'),
  engine: require('../../../assets/art/hangar.webp'),
};
export type Backdrop = keyof typeof BG;

/** Deterministic pseudo random so stars don't jump between renders */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function useLoop(ms: number, delay = 0) {
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([Animated.delay(delay), Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: true })])
    );
    loop.start();
    return () => loop.stop();
  }, [v, ms, delay]);
  return v;
}

/** One depth layer of stars drifting past the ship (two copies = endless) */
const StarLayer = memo(function StarLayer({ count, size, ms, seed, w, h, color = '#FFFFFF' }: { count: number; size: number; ms: number; seed: number; w: number; h: number; color?: string }) {
  const v = useLoop(ms);
  const [stars] = useState(() => {
    const r = seeded(seed);
    return Array.from({ length: count }, () => ({ x: r(), y: r(), s: size * (0.6 + r() * 0.8), o: 0.45 + r() * 0.55 }));
  });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-h, 0] }) }] }]}>
      {[0, 1].map((k) =>
        stars.map((s, i) => (
          <View key={`${k}-${i}`} style={{ position: 'absolute', left: s.x * w, top: s.y * h + k * h, width: s.s, height: s.s, borderRadius: s.s, backgroundColor: color, opacity: s.o }} />
        ))
      )}
    </Animated.View>
  );
});

function ShootingStar({ w, h }: { w: number; h: number }) {
  const v = useLoop(1100, 5200);
  return (
    <Animated.View
      style={{
        position: 'absolute',
        top: h * 0.12,
        left: w * 0.1,
        opacity: v.interpolate({ inputRange: [0, 0.1, 0.8, 1], outputRange: [0, 1, 1, 0] }),
        transform: [
          { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-80, w * 0.9] }) },
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, h * 0.32] }) },
          { rotate: `${(Math.atan2(h * 0.32, w * 0.9 + 80) * 180) / Math.PI}deg` },
        ],
      }}
    >
      <LinearGradient colors={['rgba(255,255,255,0)', '#BFEFFF', '#FFFFFF']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.trail} />
    </Animated.View>
  );
}

/** Live space seen through a window or behind the screens */
export function LiveSky({ kind = 'space', w, h }: { kind?: Backdrop; w: number; h: number }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Image source={BG[kind]} style={StyleSheet.absoluteFill} contentFit="cover" />
      {w > 0 && h > 0 && kind !== 'engine' ? (
        <>
          <StarLayer count={26} size={2} ms={26000} seed={7} w={w} h={h} />
          <StarLayer count={12} size={3.4} ms={13000} seed={21} w={w} h={h} color="#CDEBFF" />
          <ShootingStar w={w} h={h} />
        </>
      ) : null}
    </View>
  );
}

export function SpaceBackground({ children, kind = 'space' }: { children?: ReactNode; kind?: Backdrop }) {
  const { width, height } = useWindowDimensions();
  return (
    <View style={[styles.root, Platform.OS === 'web' && ({ userSelect: 'none' } as object)]}>
      <LiveSky key={`${Math.round(width / 50)}`} kind={kind} w={width} h={height} />
      <LinearGradient pointerEvents="none" colors={['rgba(10,5,48,0.55)', 'rgba(10,5,48,0.05)', 'rgba(10,5,48,0.6)']} style={StyleSheet.absoluteFill} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.sky0, overflow: 'hidden' },
  trail: { width: 110, height: 3, borderRadius: 3 },
});
