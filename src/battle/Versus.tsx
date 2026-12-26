import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Ship } from '@/src/components/ui/Art';
import { Title3D } from '@/src/components/ui/Title3D';
import { playSound } from '@/src/sound/sounds';
import type { LevelId } from '@/src/storage/progress';
import { FOES } from './foes';

/** Full-screen "my ship ضد the thief" card at the start of a mission (2 s, never blocks touches) */
export function Versus({ foe, onDone }: { foe: LevelId; onDone: () => void }) {
  const { width: w, height: h } = useWindowDimensions();
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    playSound('versus');
    const a = Animated.timing(v, { toValue: 1, duration: 2000, easing: Easing.linear, useNativeDriver: true });
    a.start(({ finished }) => finished && onDone());
    return () => a.stop();
  }, [v, onDone]);
  const F = FOES[foe];
  const S = Math.min(w * 0.66, h * 0.36, 330);
  const slide = (from: number) => v.interpolate({ inputRange: [0, 0.16, 0.86, 1], outputRange: [from, 0, 0, from], extrapolate: 'clamp' });
  const slant = Math.max(w, h) * 1.6;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[styles.half, { transform: [{ translateY: slide(-h * 0.75) }] }]}>
        <View style={[styles.slab, { width: slant, height: slant, left: (w - slant) / 2, bottom: h / 2, borderBottomWidth: 9 }]}>
          <LinearGradient colors={['#1A0B3E', F.dark, F.color]} locations={[0.6, 0.85, 1.2]} style={StyleSheet.absoluteFill} />
        </View>
        <View style={{ position: 'absolute', left: w * 0.06, top: h * 0.25 - S * 0.56, alignItems: 'center' }}>
          <Image source={F.img} style={{ width: S, height: S }} contentFit="contain" />
        </View>
        <View style={{ position: 'absolute', right: 18, top: h * 0.1 }}>
          <Title3D text={F.name} size={Math.min(36, w * 0.085)} color="#FFFFFF" edge={F.color} outline="#1A0733" />
        </View>
      </Animated.View>
      <Animated.View style={[styles.half, { transform: [{ translateY: slide(h * 0.75) }] }]}>
        <View style={[styles.slab, { width: slant, height: slant, left: (w - slant) / 2, top: h / 2, borderTopWidth: 9 }]}>
          <LinearGradient colors={['#4FD8FF', '#0B5BD6', '#0B1450']} locations={[0, 0.14, 0.45]} style={StyleSheet.absoluteFill} />
        </View>
        <View style={{ position: 'absolute', right: w * 0.1, bottom: h * 0.25 - S * 0.6 }}>
          <Ship size={S * 0.86} />
        </View>
        <View style={{ position: 'absolute', left: 18, bottom: h * 0.1 }}>
          <Title3D text="سفينتك" size={Math.min(36, w * 0.085)} color="#FFFFFF" edge="#0B84F0" outline="#071A4A" />
        </View>
      </Animated.View>
      <Animated.View
        style={[styles.vs, { opacity: v.interpolate({ inputRange: [0, 0.17, 0.19, 0.86, 0.93], outputRange: [0, 0, 1, 1, 0] }), transform: [{ scale: v.interpolate({ inputRange: [0, 0.17, 0.27, 0.33, 1], outputRange: [3.4, 3.4, 0.9, 1.05, 1.1] }) }, { rotate: '-6deg' }] }]}
      >
        <Title3D text="ضد" size={84} color="#FFE66B" edge="#FF5A1F" outline="#4A0A00" />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  half: { ...StyleSheet.absoluteFill },
  slab: { position: 'absolute', transform: [{ rotate: '-7deg' }], borderColor: '#FFE66B', overflow: 'hidden' },
  vs: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
