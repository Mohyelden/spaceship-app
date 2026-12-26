import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { useFx } from '@/src/fx/fxStore';
import { useStudent } from '@/src/store/gameStore';
import { fonts } from '@/src/theme/typography';
import { Icon } from './Icon';

/** Glowing energy tube; fills from the right (Arabic) and the little ship rides on its tip */
export function EnergyBar({ value, label, ship }: { value: number; label?: string; ship?: boolean }) {
  const v = useState(() => new Animated.Value(value))[0];
  const flow = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    Animated.timing(v, { toValue: value, duration: 700, easing: Easing.out(Easing.back(1.4)), useNativeDriver: false }).start();
  }, [value, v]);
  useEffect(() => {
    const l = Animated.loop(Animated.timing(flow, { toValue: 1, duration: 1500, easing: Easing.linear, useNativeDriver: true }));
    l.start();
    return () => l.stop();
  }, [flow]);
  const pos = v.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'], extrapolate: 'clamp' });
  return (
    <View style={styles.tubeWrap} accessible accessibilityLabel={label}>
      <View style={styles.tube}>
        <Animated.View style={[styles.fill, { width: pos }]}>
          <LinearGradient colors={['#B6FF7A', '#35E07A', '#0FB46A']} style={StyleSheet.absoluteFill} />
          <Animated.View style={[styles.flow, { transform: [{ translateX: flow.interpolate({ inputRange: [0, 1], outputRange: [340, -90] }) }, { skewX: '-24deg' }] }]} />
        </Animated.View>
        <View style={styles.tubeShine} />
      </View>
      {ship ? (
        <Animated.View style={[styles.rider, { right: pos }]}>
          <View style={{ transform: [{ rotate: '-55deg' }] }}>
            <Icon name="ship" size={38} />
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}

/** Crystal purse: bounces whenever crystals land in it */
export function CrystalCounter({ big }: { big?: boolean }) {
  const n = useStudent()?.crystals ?? 0;
  const bump = useState(() => new Animated.Value(1))[0];
  const last = useRef(n);
  useEffect(() => {
    if (n > last.current) Animated.sequence([Animated.delay(big ? 0 : 650), Animated.timing(bump, { toValue: 1.25, duration: 110, useNativeDriver: true }), Animated.spring(bump, { toValue: 1, friction: 4, useNativeDriver: true })]).start();
    last.current = n;
  }, [n, bump, big]);
  return (
    <Animated.View style={[styles.pill, { transform: [{ scale: bump }] }]} accessible accessibilityLabel={`${n} كريستالة`}>
      <Icon name="crystal" size={30} />
      <Text style={styles.pillText}>{n}</Text>
    </Animated.View>
  );
}

/** Playing HUD: crystals · energy of this mission · combo */
export function GameHud({ progress }: { progress: number }) {
  const combo = useFx((s) => s.combo);
  return (
    <View style={styles.hud}>
      <View style={{ flex: 1 }}>
        <View style={{ marginHorizontal: 14 }}>
          <EnergyBar value={progress} ship label={`طاقة المحرك ${Math.round(progress * 100)}٪`} />
        </View>
      </View>
      {combo >= 2 ? (
        <View style={[styles.pill, styles.combo]}>
          <Icon name="bolt" size={24} />
          <Text style={[styles.pillText, { color: '#5A2A00' }]}>{`×${combo}`}</Text>
        </View>
      ) : null}
      <CrystalCounter />
    </View>
  );
}

const styles = StyleSheet.create({
  hud: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, marginBottom: 8 },
  tubeWrap: { width: '100%', height: 30, justifyContent: 'center' },
  tube: { height: 20, borderRadius: 10, backgroundColor: '#0B0F3C', borderWidth: 2.5, borderColor: '#8FA0F5', overflow: 'hidden', flexDirection: 'row-reverse' },
  tubeShine: { position: 'absolute', top: 2, left: 8, right: 8, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.35)' },
  fill: { height: '100%', borderRadius: 8, overflow: 'hidden' },
  flow: { position: 'absolute', top: 0, bottom: 0, left: 0, width: 26, backgroundColor: 'rgba(255,255,255,0.4)' },
  rider: { position: 'absolute', marginRight: -19 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 36, paddingLeft: 4, paddingRight: 12, borderRadius: 18, backgroundColor: '#141A55', borderWidth: 2, borderColor: '#5FD4F4' },
  combo: { backgroundColor: '#FFC629', borderColor: '#FFF3B0' },
  pillText: { fontFamily: fonts.black, color: '#FFFFFF', fontSize: 18, lineHeight: 26 },
});
