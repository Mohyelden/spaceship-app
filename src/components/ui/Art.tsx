import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import type { LevelId, SkinId } from '@/src/storage/progress';
import { useSkin } from '@/src/store/gameStore';

const ROBOT = {
  idle: require('../../../assets/art/robot-idle.webp'),
  happy: require('../../../assets/art/robot-happy.webp'),
  think: require('../../../assets/art/robot-think.webp'),
  sad: require('../../../assets/art/robot-sad.webp'),
};
const SHIP: Record<SkinId, number> = {
  classic: require('../../../assets/art/ship-classic.webp'),
  comet: require('../../../assets/art/ship-comet.webp'),
  galaxy: require('../../../assets/art/ship-galaxy.webp'),
  gold: require('../../../assets/art/ship-gold.webp'),
};
const PLANET: Record<LevelId, number> = {
  prep: require('../../../assets/art/planet-prep.webp'),
  level1: require('../../../assets/art/planet-level1.webp'),
  level2: require('../../../assets/art/planet-level2.webp'),
};
export type Mood = keyof typeof ROBOT;

/** The 3D co-pilot: talks, thinks, celebrates and comforts */
export function Robot({ size = 84, mood = 'idle' }: { size?: number; mood?: Mood }) {
  return <Image source={ROBOT[mood]} style={{ width: size, height: size * 1.12 }} contentFit="contain" accessible={false} />;
}

/** The player's own ship (skin chosen in the garage unless given) */
export function Ship({ size = 160, skin }: { size?: number; skin?: SkinId }) {
  const mine = useSkin();
  return <Image source={SHIP[skin ?? mine]} style={{ width: size, height: size * 1.28 }} contentFit="contain" accessible={false} />;
}

export function Planet({ size = 150, level, dim }: { size?: number; level: LevelId; dim?: boolean }) {
  return <Image source={PLANET[level]} autoplay={!dim} style={{ width: size, height: size, opacity: dim ? 0.42 : 1 }} contentFit="contain" accessible={false} />;
}

/** Gentle endless floating */
export function Float({ children, by = 8, ms = 1700, delay = 0 }: { children: React.ReactNode; by?: number; ms?: number; delay?: number }) {
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    const ease = { duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: true };
    const loop = Animated.sequence([
      Animated.delay(delay),
      Animated.loop(Animated.sequence([Animated.timing(v, { toValue: 1, ...ease }), Animated.timing(v, { toValue: 0, ...ease })])),
    ]);
    loop.start();
    return () => loop.stop();
  }, [v, ms, delay]);
  return <Animated.View style={{ transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [by / 2, -by / 2] }) }] }}>{children}</Animated.View>;
}

/** Springs in when it appears */
export function PopIn({ children, delay = 0, from = 0.3, style }: { children: React.ReactNode; delay?: number; from?: number; style?: object }) {
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    const a = Animated.spring(v, { toValue: 1, friction: 5, tension: 70, delay, useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [v, delay]);
  return (
    <Animated.View style={[style, { opacity: v.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [from, 1] }) }] }]}>
      {children}
    </Animated.View>
  );
}

export const Spacer = ({ h }: { h: number }) => <View style={{ height: h }} />;
