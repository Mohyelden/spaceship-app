import { type ReactNode, useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import Svg, { Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { fonts } from '@/src/theme/typography';
import { Float, PopIn, Robot, Ship } from './ui/Art';
import { Panel } from './ui/Gloss';
import { Icon, plain } from './ui/Icon';
import { Screen } from './ui/Screen';
import { CountUp, StarsProgress } from './ui/StarsProgress';
import { Title3D } from './ui/Title3D';

const COLORS = ['#FFC629', '#25B4FF', '#FF5DBE', '#2BD466', '#FF9331', '#8B4DFF', '#FFFFFF'];

/** Paper confetti: tumbling strips, squares and dots */
export function Confetti({ count = 44 }: { count?: number }) {
  const { width, height } = useWindowDimensions();
  const [items] = useState(() =>
    Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      delay: Math.random() * 1400,
      dur: 2300 + Math.random() * 2200,
      c: COLORS[i % COLORS.length],
      w: 7 + Math.random() * 7,
      h: i % 3 ? 12 + Math.random() * 10 : 9,
      sway: 30 + Math.random() * 60,
      turns: 2 + Math.random() * 4,
      round: i % 5 === 0,
      v: new Animated.Value(0),
    }))
  );
  useEffect(() => {
    const anims = items.map((it) =>
      Animated.loop(Animated.sequence([Animated.delay(it.delay), Animated.timing(it.v, { toValue: 1, duration: it.dur, easing: Easing.linear, useNativeDriver: true })]))
    );
    anims.forEach((a) => a.start());
    return () => anims.forEach((a) => a.stop());
  }, [items]);
  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none">
      {items.map((it, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute', left: it.x, top: -30, width: it.w, height: it.h, borderRadius: it.round ? 20 : 2, backgroundColor: it.c,
            transform: [
              { translateY: it.v.interpolate({ inputRange: [0, 1], outputRange: [0, height + 60] }) },
              { translateX: it.v.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, it.sway, 0, -it.sway, 0] }) },
              { rotateX: it.v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${it.turns * 360}deg`] }) },
              { rotateZ: it.v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${it.turns * 140}deg`] }) },
            ],
          }}
        />
      ))}
    </View>
  );
}

/** Rotating light rays behind a prize */
export function Rays({ size = 420 }: { size?: number }) {
  const spin = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    const l = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 16000, easing: Easing.linear, useNativeDriver: true }));
    l.start();
    return () => l.stop();
  }, [spin]);
  const c = size / 2;
  const d = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2, b = a + Math.PI / 14;
    return `M ${c} ${c} L ${c + c * Math.cos(a)} ${c + c * Math.sin(a)} L ${c + c * Math.cos(b)} ${c + c * Math.sin(b)} Z`;
  }).join(' ');
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', width: size, height: size, transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id="ray" cx={c} cy={c} r={c} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#FFE98A" stopOpacity="0.85" />
            <Stop offset="1" stopColor="#FFB52E" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Path d={d} fill="url(#ray)" />
      </Svg>
    </Animated.View>
  );
}

/** Level complete / final screen: stars land one by one, prize crystals, ship repair bar, actions */
export function Celebration({
  stars,
  bigStars,
  title,
  message,
  gift = 0,
  children,
}: {
  /** stars for the progress bar (total earned) */
  stars: number;
  /** how many big stars to show in the middle */
  bigStars: number;
  title: string;
  message: string;
  /** crystals just earned (hidden when 0) */
  gift?: number;
  children: ReactNode;
}) {
  const { width } = useWindowDimensions();
  const main = Math.min(170, width * 0.4);
  return (
    <Screen scroll center>
      <Confetti />
      <View style={styles.wrap}>
        <View style={[styles.stage, { height: main * 1.45 }]}>
          <Rays size={main * 2.6} />
          <View style={styles.starsRow}>
            {Array.from({ length: bigStars }, (_, i) => {
              const big = bigStars === 1 || i === Math.floor(bigStars / 2);
              return (
                <PopIn key={i} delay={250 + i * 330} from={3} style={{ marginHorizontal: -main * 0.07, marginBottom: big ? main * 0.18 : 0, zIndex: big ? 2 : 1 }}>
                  <Float by={big ? 12 : 7} ms={1200 + i * 200}>
                    <Icon name="starSpin" size={big ? main : main * 0.72} />
                  </Float>
                </PopIn>
              );
            })}
          </View>
        </View>
        <PopIn delay={300}>
          <Title3D text={plain(title)} size={Math.min(34, width * 0.075)} color="#FFE66B" edge="#FF7A00" outline="#4A1200" />
        </PopIn>
        <Panel bodyStyle={styles.card} style={{ width: '100%' }}>
          <View style={styles.msgRow}>
            {bigStars === 3 ? <Ship size={74} /> : <Robot size={88} mood="happy" />}
            <Text style={styles.msg}>{plain(message)}</Text>
          </View>
          {gift > 0 ? (
          <View style={styles.prize}>
            <Text style={styles.prizeText}>+</Text>
            <CountUp to={gift} style={styles.prizeText} />
            <Icon name="crystalSpin" size={42} />
          </View>
          ) : null}
          <StarsProgress stars={stars} compact />
        </Panel>
        <View style={styles.actions}>{children}</View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 10, paddingVertical: 8 },
  stage: { alignItems: 'center', justifyContent: 'center', width: '100%' },
  starsRow: { flexDirection: 'row', alignItems: 'flex-end' },
  card: { padding: 12, gap: 6 },
  msgRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6 },
  msg: { flex: 1, fontFamily: fonts.bold, color: '#FFFFFF', fontSize: 18, lineHeight: 28, textAlign: 'right' },
  prize: { flexDirection: 'row', alignSelf: 'center', alignItems: 'center', gap: 2, backgroundColor: 'rgba(0,0,0,0.28)', borderRadius: 22, paddingHorizontal: 16 },
  prizeText: { fontFamily: fonts.black, color: '#8CF0FF', fontSize: 28, lineHeight: 42 },
  actions: { width: '100%', gap: 9 },
});
