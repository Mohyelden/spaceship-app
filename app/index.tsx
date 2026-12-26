import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { Float, PopIn, Robot, Ship } from '@/src/components/ui/Art';
import { SpaceBackground } from '@/src/components/ui/SpaceBackground';
import { Title3D } from '@/src/components/ui/Title3D';
import { playSound } from '@/src/sound/sounds';
import { fonts } from '@/src/theme/typography';

/** 1.1 Splash: the ship blasts in, game name, motivating sound, auto → story video after 3 s */
export default function Splash() {
  const router = useRouter();
  const { height: h, width: w } = useWindowDimensions();
  const fly = useState(() => new Animated.Value(0))[0];
  const warp = useState(() => new Animated.Value(0))[0];

  useEffect(() => {
    playSound('launch');
    Animated.timing(fly, { toValue: 1, duration: 1100, easing: Easing.out(Easing.back(1.3)), useNativeDriver: true }).start();
    Animated.loop(Animated.timing(warp, { toValue: 1, duration: 700, easing: Easing.linear, useNativeDriver: true })).start();
    const t = setTimeout(() => router.replace('/intro-video'), 3000);
    return () => clearTimeout(t);
  }, [router, fly, warp]);

  const ship = Math.min(250, h * 0.3, w * 0.62);
  return (
    <SpaceBackground>
      {/* speed lines */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {Array.from({ length: 14 }, (_, i) => (
          <Animated.View
            key={i}
            style={{
              position: 'absolute', left: `${(i * 37) % 100}%`, top: -160, width: 3, height: 70 + ((i * 53) % 90), borderRadius: 3,
              backgroundColor: i % 3 ? 'rgba(255,255,255,0.35)' : 'rgba(127,227,255,0.6)',
              transform: [{ translateY: warp.interpolate({ inputRange: [0, 1], outputRange: [((i * 131) % 400) - 200, h + 200] }) }],
            }}
          />
        ))}
      </View>
      <View style={styles.center}>
        <Animated.View style={{ transform: [{ translateY: fly.interpolate({ inputRange: [0, 1], outputRange: [h * 0.8, 0] }) }] }}>
          <Float by={14} ms={900}>
            <Ship size={ship} />
          </Float>
        </Animated.View>
        <PopIn delay={650}>
          <Title3D text="سفينة الفضاء" size={Math.min(62, w * 0.15)} color="#FFE66B" edge="#FF7A00" outline="#4A1200" />
        </PopIn>
        <PopIn delay={1000} style={styles.tagRow}>
          <Robot size={74} mood="happy" />
          <Text style={styles.tag}>مغامرة إصلاح المحركات</Text>
        </PopIn>
      </View>
    </SpaceBackground>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 20 },
  tagRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6 },
  tag: { fontFamily: fonts.black, fontSize: 21, lineHeight: 32, color: '#FFFFFF', textShadowColor: '#2A0F73', textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 2 },
});
