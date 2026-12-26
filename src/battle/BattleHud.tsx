import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { IconButton } from '@/src/components/ui/Button';
import { CrystalCounter } from '@/src/components/ui/GameHud';
import { Icon, plain } from '@/src/components/ui/Icon';
import { Float, Ship } from '@/src/components/ui/Art';
import { LiveSky } from '@/src/components/ui/SpaceBackground';
import { useFx } from '@/src/fx/fxStore';
import { playSound } from '@/src/sound/sounds';
import type { LevelId } from '@/src/storage/progress';
import { fonts } from '@/src/theme/typography';
import { useRoom } from '@/src/components/ui/useRoom';
import { FOES } from './foes';

export const arenaH = (screenH: number) => (screenH < 620 ? 62 : screenH < 720 ? 74 : 96);

/**
 * The top of every mission: my ship (right) against the energy thief (left).
 * A right answer fires a laser, a wrong one lets the thief hit my shield. It only shows what the
 * exercise below reports – it never changes questions, hints or statistics.
 */
export function BattleHud({ title, onBack, left, foe, hp, intro }: { title: string; onBack: () => void; left?: ReactNode; foe: LevelId; /** 1 full … 0 defeated */ hp: number; /** play the "versus" card first */ intro?: boolean }) {
  const { width, height } = useRoom();
  const H = arenaH(height);
  const [w, setW] = useState(0);
  const event = useFx((s) => s.event);
  const combo = useFx((s) => s.combo);
  const seen = useRef(event?.id ?? 0);
  const [hurt, setHurt] = useState(false);
  const [v] = useState(() => ({ laser: new Animated.Value(0), hit: new Animated.Value(0), orb: new Animated.Value(0), shake: new Animated.Value(0), shield: new Animated.Value(0), out: new Animated.Value(0), hp: new Animated.Value(hp), recoil: new Animated.Value(0) }));
  const [dmg, setDmg] = useState(0);
  const dead = hp <= 0;

  useEffect(() => {
    if (intro) useFx.getState().versus(foe);
  }, [intro, foe]);

  useEffect(() => {
    if (!event || event.id === seen.current) return;
    seen.current = event.id;
    const run = (a: Animated.Value, ms: number, delay = 0) => {
      a.setValue(0);
      return Animated.timing(a, { toValue: 1, duration: ms, delay, easing: Easing.linear, useNativeDriver: true });
    };
    if (event.kind === 'correct') {
      playSound('laser');
      const t1 = setTimeout(() => {
        setHurt(true);
        setDmg(event.gain * 10);
        playSound('boom');
      }, 230);
      const t2 = setTimeout(() => setHurt(false), 1150);
      Animated.parallel([run(v.recoil, 300), run(v.laser, 260), run(v.hit, 900, 220)]).start();
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
    const t = setTimeout(() => playSound('zap'), 330);
    Animated.parallel([run(v.orb, 380), run(v.shield, 650, 330), run(v.shake, 420, 340)]).start();
    return () => clearTimeout(t);
  }, [event, v]);

  useEffect(() => {
    Animated.timing(v.hp, { toValue: hp, duration: 500, delay: 260, easing: Easing.out(Easing.quad), useNativeDriver: false }).start();
    if (hp <= 0) Animated.timing(v.out, { toValue: 1, duration: 1100, delay: 700, easing: Easing.in(Easing.quad), useNativeDriver: true }).start();
    else v.out.setValue(0);
  }, [hp, v]);

  const F = FOES[foe];
  const foeS = H * 1.22, shipS = H * 0.62;
  const x0 = w - 18 - shipS * 1.05, x1 = 12 + foeS * 0.62; // laser from → to
  const y = H * 0.5;
  const inter = (a: Animated.Value, inR: number[], outR: number[] | string[]) => a.interpolate({ inputRange: inR, outputRange: outR as number[], extrapolate: 'clamp' });

  return (
    <View style={styles.bleed} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <View style={styles.sky}>
        <LiveSky key={Math.round(w / 40)} kind="cabin" w={w} h={H + 60} />
        <LinearGradient colors={['rgba(10,6,50,0.75)', 'rgba(10,6,50,0)', F.dark]} locations={[0, 0.5, 1.6]} style={StyleSheet.absoluteFill} />
      </View>

      <View style={styles.top}>
        <IconButton icon="back" label="رجوع" onPress={onBack} size={42} />
        <Text style={[styles.title, width < 380 && { fontSize: 16 }]} numberOfLines={1}>
          {plain(title)}
        </Text>
        {left}
        <CrystalCounter />
      </View>

      <Animated.View style={{ height: H, transform: [{ translateX: inter(v.shake, [0, 0.2, 0.4, 0.6, 0.8, 1], [0, -9, 8, -5, 4, 0]) }] }} accessible accessibilityLabel={`طاقة ${F.name} ${Math.round(hp * 100)}٪`}>
        {/* life of the thief */}
        <View style={styles.mid} pointerEvents="none">
          <Text style={[styles.foeName, { color: F.color }]}>{dead ? 'انتصرنا!' : F.name}</Text>
          <View style={styles.hp}>
            <Animated.View style={[styles.hpFill, { width: v.hp.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'], extrapolate: 'clamp' }) }]}>
              <LinearGradient colors={hp > 0.5 ? ['#D6FF8A', '#3DDB5C', '#0E9A4A'] : hp > 0.25 ? ['#FFF08A', '#FFB81F', '#D97800'] : ['#FFB0B8', '#FF4560', '#B80F35']} style={StyleSheet.absoluteFill} />
            </Animated.View>
            <View style={styles.hpShine} />
          </View>
          <View style={{ height: 26, justifyContent: 'center' }}>
            {combo >= 2 ? (
              <View style={styles.combo}>
                <Icon name="bolt" size={20} />
                <Text style={styles.comboText}>{`×${combo}`}</Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* thief */}
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute', left: 4, top: (H - foeS) / 2 - 4,
            opacity: inter(v.out, [0, 0.75, 1], [1, 1, 0]),
            transform: [
              { translateX: Animated.add(inter(v.hit, [0, 0.12, 0.25, 0.4, 0.6, 1], [0, -16, 9, -6, 3, 0]), Animated.add(inter(v.orb, [0, 0.3, 0.6, 1], [0, 16, 4, 0]), inter(v.out, [0, 1], [0, -w * 0.25]))) },
              { translateY: inter(v.out, [0, 0.4, 1], [0, 8, -H]) },
              { rotate: inter(v.out, [0, 1], ['0deg', '-900deg']) },
              { scale: Animated.multiply(inter(v.hit, [0, 0.1, 0.3, 1], [1, 0.84, 1.08, 1]), inter(v.out, [0, 1], [1, 0.1])) },
            ],
          }}
        >
          <Float by={6} ms={1100}>
            <Image source={F.img} style={{ width: foeS, height: foeS, opacity: hurt || dead ? 0 : 1 }} contentFit="contain" />
            <Image source={F.hurt} style={[StyleSheet.absoluteFill, { opacity: hurt || dead ? 1 : 0 }]} contentFit="contain" />
          </Float>
        </Animated.View>

        {/* my ship */}
        <Animated.View
          pointerEvents="none"
          style={{ position: 'absolute', right: 12, top: (H - shipS * 1.28) / 2, transform: [{ translateX: inter(v.recoil, [0, 0.2, 1], [0, 13, 0]) }] }}
        >
          <Float by={7} ms={1300}>
            <View style={{ transform: [{ rotate: '-62deg' }] }}>
              <Ship size={shipS} />
            </View>
          </Float>
          <Animated.View style={[styles.bubble, { width: shipS * 1.7, height: shipS * 1.7, borderRadius: shipS, left: -shipS * 0.35, top: -shipS * 0.2, opacity: inter(v.shield, [0, 0.1, 0.6, 1], [0, 1, 0.7, 0]), transform: [{ scale: inter(v.shield, [0, 0.15, 1], [0.7, 1.1, 1]) }] }]} />
        </Animated.View>

        {w > 0 ? (
          <>
            {/* laser */}
            <Animated.View
              pointerEvents="none"
              style={[styles.laser, { left: x0 - 34, top: y - 5, opacity: inter(v.laser, [0, 0.05, 0.95, 1], [0, 1, 1, 0]), transform: [{ translateX: inter(v.laser, [0, 1], [0, x1 - x0]) }, { scaleX: inter(v.laser, [0, 0.3, 1], [0.4, 1.5, 1]) }] }]}
            >
              <LinearGradient colors={['#FFFFFF', '#6FF2FF', 'rgba(37,180,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1, borderRadius: 6 }} />
            </Animated.View>
            {/* impact */}
            <Animated.View pointerEvents="none" style={[styles.boom, { left: x1 - 40, top: y - 40, opacity: inter(v.hit, [0, 0.03, 0.35], [0, 1, 0]), transform: [{ scale: inter(v.hit, [0, 0.35], [0.2, 1.6]) }] }]} />
            <Animated.View pointerEvents="none" style={{ position: 'absolute', left: x1 + 4, top: y - 30, opacity: inter(v.hit, [0, 0.05, 0.7, 1], [0, 1, 1, 0]), transform: [{ translateY: inter(v.hit, [0, 1], [8, -26]) }, { scale: inter(v.hit, [0, 0.12, 0.2], [0.4, 1.35, 1]) }] }}>
              <Text style={styles.dmg}>{dmg ? `-${dmg}` : ''}</Text>
            </Animated.View>
            {/* the thief shoots back */}
            <Animated.View
              pointerEvents="none"
              style={[styles.orb, { backgroundColor: F.color, left: x1, top: y - 11, opacity: inter(v.orb, [0, 0.1, 0.95, 1], [0, 1, 1, 0]), transform: [{ translateX: inter(v.orb, [0, 0.2, 1], [0, 0, x0 - x1]) }, { translateY: inter(v.orb, [0, 0.6, 1], [0, -14, 0]) }] }]}
            />
          </>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  bleed: { marginHorizontal: -14, marginTop: -10, paddingTop: 8, marginBottom: 6 },
  sky: { ...StyleSheet.absoluteFill, borderBottomLeftRadius: 26, borderBottomRightRadius: 26, borderWidth: 4, borderTopWidth: 0, borderColor: '#8FA0F5', overflow: 'hidden', backgroundColor: '#0B0F3C' },
  top: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, paddingHorizontal: 12, height: 48 },
  title: { flex: 1, textAlign: 'right', fontFamily: fonts.black, color: '#FFFFFF', fontSize: 19, lineHeight: 28, textShadowColor: '#2A0F73', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 2 },
  mid: { position: 'absolute', left: '34%', right: '30%', top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', paddingBottom: 4 },
  foeName: { fontFamily: fonts.black, fontSize: 16, lineHeight: 24, textShadowColor: '#10053A', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 2 },
  hp: { width: '100%', height: 17, borderRadius: 9, borderWidth: 2.5, borderColor: '#FFFFFF', backgroundColor: '#3A0B2E', overflow: 'hidden' },
  hpFill: { height: '100%', overflow: 'hidden' },
  hpShine: { position: 'absolute', left: 5, right: 5, top: 1.5, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.55)' },
  combo: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFC629', borderRadius: 12, borderWidth: 2, borderColor: '#FFF3B0', paddingHorizontal: 8, height: 25 },
  comboText: { fontFamily: fonts.black, color: '#5A2A00', fontSize: 15, lineHeight: 22 },
  bubble: { position: 'absolute', borderWidth: 4, borderColor: '#8CF0FF', backgroundColor: 'rgba(79,216,255,0.3)' },
  laser: { position: 'absolute', width: 70, height: 10 },
  boom: { position: 'absolute', width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(255,240,150,0.9)', borderWidth: 8, borderColor: '#FF8A1F' },
  dmg: { fontFamily: fonts.black, fontSize: 25, lineHeight: 36, color: '#FFE66B', textShadowColor: '#A01020', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 1 },
  orb: { position: 'absolute', width: 22, height: 22, borderRadius: 11, borderWidth: 4, borderColor: 'rgba(255,255,255,0.8)' },
});
