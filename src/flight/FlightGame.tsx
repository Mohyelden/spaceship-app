import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, Easing, interpolate, useAnimatedStyle, useFrameCallback, useSharedValue, withDelay, withSequence, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient as SvgGradient, Line, Polygon, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { FOES } from '@/src/battle/foes';
import { PopIn } from '@/src/components/ui/Art';
import { IconButton } from '@/src/components/ui/Button';
import { Icon } from '@/src/components/ui/Icon';
import { Title3D } from '@/src/components/ui/Title3D';
import { buzz } from '@/src/fx/haptics';
import { playSound } from '@/src/sound/sounds';
import type { LevelId, SkinId } from '@/src/storage/progress';
import { useSkin } from '@/src/store/gameStore';
import { fonts } from '@/src/theme/typography';
import { FINISH, gateAt, makeCourse, makeQuestions, QUESTIONS, type Item } from './course';

const BACK: Record<SkinId, number> = {
  classic: require('../../assets/art/shipback-classic.webp'),
  comet: require('../../assets/art/shipback-comet.webp'),
  galaxy: require('../../assets/art/shipback-galaxy.webp'),
  gold: require('../../assets/art/shipback-gold.webp'),
};
const PLANETS: Record<LevelId, number> = {
  prep: require('../../assets/art/planet-prep.webp'),
  level1: require('../../assets/art/planet-level1.webp'),
  level2: require('../../assets/art/planet-level2.webp'),
};
const ROCKS = [require('../../assets/art/rock-1.webp'), require('../../assets/art/rock-2.webp')];
const PORTAL = { blue: require('../../assets/art/portal-blue.webp'), green: require('../../assets/art/portal-green.webp'), red: require('../../assets/art/portal-red.webp') };
const GEM = require('../../assets/art/icon-crystal.webp');

export type FlightResult = { right: number; gems: number; score: number };
type World = { cx: number; horizon: number; floor: number; lane: number };

/** perspective: 1 at the ship, shrinking towards the horizon */
const persp = (z: number) => {
  'worklet';
  return 1 / (1 + 0.16 * Math.max(z, -2.4));
};

/** 3D chase to the next planet: steer with one finger, collect gems, dodge rocks, fly through the right answer */
export function FlightGame({ level, onDone, onExit, exitLabel }: { level: LevelId; onDone: (r: FlightResult) => void; onExit: () => void; exitLabel: string }) {
  const { width: W, height: H } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const skin = useSkin();
  const [questions] = useState(() => makeQuestions(level));
  const [course] = useState(makeCourse);
  const [q, setQ] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(() => Array(QUESTIONS).fill(null));
  const [gems, setGems] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [count, setCount] = useState(3);
  const [cheer, setCheer] = useState<{ id: number; text: string; bad?: boolean } | null>(null);
  const [foeHurt, setFoeHurt] = useState(false);
  const tally = useRef({ right: 0, gems: 0, over: false });

  const world: World = useMemo(() => {
    const lane = Math.min(W * 0.31, 170, H * 0.21);
    return { cx: W / 2, horizon: insets.top + Math.max(H * 0.33, 178), floor: H - insets.bottom - Math.max(H * 0.14, lane * 0.75), lane };
  }, [W, H, insets.top, insets.bottom]);

  const dist = useSharedValue(0);
  const speed = useSharedValue(0);
  const running = useSharedValue(false);
  const x = useSharedValue(0);
  const target = useSharedValue(0);
  const boost = useSharedValue(0);
  const shake = useSharedValue(0);
  const blink = useSharedValue(0);
  const laser = useSharedValue(0);
  const landing = useSharedValue(0);
  const hits = useSharedValue<Record<number, number>>({});
  const at = useMemo(() => course.map((i) => ({ id: i.id, d: i.d, lane: i.lane, k: i.kind === 'gem' ? 0 : i.kind === 'rock' ? 1 : 2, q: i.q })), [course]);
  const gates = useMemo(() => questions.map((_, i) => gateAt(i)), [questions]);

  /* ---------- things that happened in the flight (JS side) ---------- */
  const say = useCallback((text: string, bad?: boolean) => setCheer((c) => ({ id: (c?.id ?? 0) + 1, text, bad })), []);
  const onGem = useCallback(() => {
    tally.current.gems++;
    setGems(tally.current.gems);
    playSound('coin');
  }, []);
  const hurt = useCallback(() => {
    buzz.bad();
    shake.set(withSequence(withTiming(1, { duration: 50 }), withTiming(-1, { duration: 70 }), withTiming(0.6, { duration: 70 }), withTiming(0, { duration: 80 })));
    blink.set(withSequence(withTiming(1, { duration: 80 }), withTiming(0, { duration: 900 })));
    setHearts((h) => h - 1);
  }, [shake, blink]);
  const onRock = useCallback(() => {
    playSound('boom');
    hurt();
  }, [hurt]);
  const onGate = useCallback(
    (i: number, lane: number) => {
      const ok = lane === questions[i].right;
      setAnswers((a) => a.map((v, k) => (k === i ? lane : v)));
      if (ok) {
        tally.current.right++;
        playSound('boost');
        playSound('laser');
        buzz.good();
        say(['مذهل!', 'سرعة خارقة!', 'أصبته!', 'يا بطل!'][i % 4]);
        boost.set(withSequence(withTiming(1, { duration: 120 }), withTiming(1, { duration: 750 }), withTiming(0, { duration: 500 })));
        laser.set(0);
        laser.set(withTiming(1, { duration: 420, easing: Easing.out(Easing.quad) }));
        setTimeout(() => {
          setFoeHurt(true);
          playSound('boom');
        }, 380);
        setTimeout(() => setFoeHurt(false), 1500);
      } else {
        playSound('zap');
        say(questions[i].full, true);
        hurt();
      }
    },
    [questions, say, boost, laser, hurt]
  );
  const onPassed = useCallback((i: number) => setQ(Math.min(i + 1, QUESTIONS - 1)), []);
  const onFinish = useCallback(() => {
    if (tally.current.over) return;
    tally.current.over = true;
    playSound('launch');
    landing.set(withTiming(1, { duration: 1500, easing: Easing.in(Easing.cubic) }));
    const { right, gems: g } = tally.current;
    setTimeout(() => onDone({ right, gems: g, score: right * 100 + g * 10 }), 1450);
  }, [landing, onDone]);

  // the co-pilot repairs the shield: a flight can never be lost
  useEffect(() => {
    if (hearts > 0) return;
    const t = setTimeout(() => {
      setHearts(3);
      playSound('unlock');
      say('تم إصلاح الدرع!');
    }, 900);
    return () => clearTimeout(t);
  }, [hearts, say]);

  useEffect(() => {
    if (count < 0) return;
    const t = setTimeout(() => {
      setCount(count - 1);
      if (count > 1) playSound('tap');
      if (count === 1) {
        playSound('boost');
        running.set(true);
      }
    }, count === 0 ? 600 : 750);
    return () => clearTimeout(t);
  }, [count, running]);
  useEffect(() => () => cancelAnimation(landing), [landing]);

  /* ---------- the world, 60 times a second on the UI thread ---------- */
  useFrameCallback((f) => {
    'worklet';
    const dt = Math.min(f.timeSincePreviousFrame ?? 16, 48) / 1000;
    x.set(x.get() + (target.get() - x.get()) * Math.min(1, dt * 13));
    if (!running.get()) return;
    const before = dist.get();
    let near = 999;
    for (const g of gates) if (g - before > 0 && g - before < near) near = g - before;
    // slow motion in front of the portals, turbo after a right answer
    const want = boost.get() > 0.05 ? 16 : near < 16 ? 4.6 : 8.5;
    speed.set(speed.get() + (want - speed.get()) * Math.min(1, dt * 5));
    const now = before + speed.get() * dt;
    dist.set(now);
    const sx = x.get(), lane = Math.round(sx);
    for (const i of at) {
      if (before < i.d && now >= i.d) {
        if (i.k === 2) {
          if (i.lane === lane) scheduleOnRN(onGate, i.q, lane);
        } else if (Math.abs(sx - i.lane) < (i.k === 0 ? 0.55 : 0.45)) {
          hits.set({ ...hits.get(), [i.id]: 1 });
          if (i.k === 0) scheduleOnRN(onGem);
          else scheduleOnRN(onRock);
        }
      }
    }
    for (let i = 0; i < gates.length; i++) if (before < gates[i] + 2 && now >= gates[i] + 2) scheduleOnRN(onPassed, i);
    if (before < FINISH && now >= FINISH) scheduleOnRN(onFinish);
  });

  const steer = useMemo(
    () =>
      Gesture.Pan()
        .minDistance(0)
        .onBegin((e) => {
          'worklet';
          target.set(Math.max(-1, Math.min(1, (e.x - world.cx) / world.lane)));
        })
        .onUpdate((e) => {
          'worklet';
          target.set(Math.max(-1, Math.min(1, (e.x - world.cx) / world.lane)));
        })
        .onFinalize(() => {
          'worklet';
          target.set(Math.round(target.get()));
        }),
    [target, world]
  );
  // arrow keys on a computer
  useEffect(() => {
    if (typeof document === 'undefined' || !document.addEventListener) return;
    const key = (e: KeyboardEvent) => {
      const s = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
      if (s) target.set(Math.max(-1, Math.min(1, Math.round(target.get()) + s)));
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [target]);

  const S = world.lane * 1.12;
  const shipStyle = useAnimatedStyle(() => {
    const l = landing.get();
    return {
      opacity: (blink.get() > 0.02 && Math.floor(blink.get() * 12) % 2 ? 0.35 : 1) * (l > 0.85 ? (1 - l) / 0.15 : 1),
      transform: [
        { translateX: world.cx + x.get() * world.lane * (1 - l) - S / 2 + shake.get() * 10 },
        { translateY: interpolate(l, [0, 1], [world.floor, world.horizon]) - S * 0.5 - boost.get() * 26 },
        { rotate: `${(target.get() - x.get()) * 34}deg` },
        { scale: (1 + boost.get() * 0.08) * (1 - l * 0.85) },
      ],
    };
  });
  const camera = useAnimatedStyle(() => ({ transform: [{ translateX: -x.get() * 14 + shake.get() * 9 }, { scale: 1.04 + boost.get() * 0.05 }] }));
  const P = Math.min(W * 0.5, H * 0.3);
  const planet = useAnimatedStyle(() => {
    const s = interpolate(dist.get(), [0, FINISH], [0.34, 1.15]) * (1 + landing.get() * 7);
    return { transform: [{ translateX: world.cx - P / 2 }, { translateY: world.horizon - P * 0.62 }, { scale: s }] };
  });
  const F = Math.min(W * 0.29, H * 0.16);
  const foe = useAnimatedStyle(() => {
    const t = dist.get();
    return {
      opacity: 1 - landing.get(),
      transform: [{ translateX: world.cx - F / 2 + Math.sin(t * 0.13) * W * 0.2 }, { translateY: world.horizon - F * 0.86 + Math.sin(t * 0.31) * 8 }],
    };
  });
  const beam = useAnimatedStyle(() => {
    const l = laser.get(), fx = world.cx + Math.sin(dist.get() * 0.13) * W * 0.2, sx = world.cx + x.get() * world.lane;
    return {
      opacity: l > 0 && l < 1 ? 1 : 0,
      transform: [{ translateX: interpolate(l, [0, 1], [sx, fx]) - 14 }, { translateY: interpolate(l, [0, 1], [world.floor - S * 0.4, world.horizon - F * 0.4]) - 40 }, { scale: 1.3 - l }],
    };
  });
  const turbo = useAnimatedStyle(() => ({ opacity: boost.get() * 0.9 }));
  const rush = useAnimatedStyle(() => ({ opacity: withDelay(0, withTiming(running.get() ? 1 : 0.4)) }));

  const { cx, horizon, floor, lane } = world;
  const yAt = (p: number) => horizon + (floor - horizon) * p;
  const edge = 1.62, back = 0.05;
  const right = answers.filter((a, i) => a === questions[i].right).length;
  const shown = course.filter((i) => i.q === q || i.q === q + 1).sort((a, b) => b.d - a.d);
  const last = answers[q];

  return (
    <GestureDetector gesture={steer}>
      <View style={styles.root} accessibilityLabel="منطقة الطيران">
        <Animated.View style={[StyleSheet.absoluteFill, camera]} pointerEvents="none">
          <Image source={require('../../assets/art/sky-main.webp')} style={StyleSheet.absoluteFill} contentFit="cover" />
          <LinearGradient colors={['rgba(8,4,44,0.25)', 'rgba(8,4,44,0)', 'rgba(120,40,255,0.25)', 'rgba(8,4,44,0.85)']} locations={[0, 0.25, 0.45, 1]} style={StyleSheet.absoluteFill} />
          <Animated.View style={[StyleSheet.absoluteFill, rush]}>
            {STARS.map((s, i) => (
              <Star key={i} s={s} dist={dist} boost={boost} w={world} />
            ))}
          </Animated.View>
          <Animated.View style={[styles.free, planet]}>
            <Image source={PLANETS[level]} style={{ width: P, height: P }} contentFit="contain" />
          </Animated.View>
          <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
            <Defs>
              <SvgGradient id="road" x1="0" y1={horizon} x2="0" y2={H} gradientUnits="userSpaceOnUse">
                <Stop offset="0" stopColor="#7FE3FF" stopOpacity="0" />
                <Stop offset="0.25" stopColor="#6A4BFF" stopOpacity="0.3" />
                <Stop offset="1" stopColor="#20B8FF" stopOpacity="0.32" />
              </SvgGradient>
              <SvgGradient id="line" x1="0" y1={horizon} x2="0" y2={H} gradientUnits="userSpaceOnUse">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
                <Stop offset="0.3" stopColor="#8CF0FF" stopOpacity="0.8" />
                <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0.95" />
              </SvgGradient>
            </Defs>
            <Polygon points={`${cx - 1.5 * lane * back},${yAt(back)} ${cx + 1.5 * lane * back},${yAt(back)} ${cx + 1.5 * lane * edge},${yAt(edge)} ${cx - 1.5 * lane * edge},${yAt(edge)}`} fill="url(#road)" />
            {[-1.5, -0.5, 0.5, 1.5].map((l) => (
              <Line key={l} x1={cx + l * lane * back} y1={yAt(back)} x2={cx + l * lane * edge + 0.01} y2={yAt(edge)} stroke="url(#line)" strokeWidth={Math.abs(l) > 1 ? 5 : 2} strokeOpacity={Math.abs(l) > 1 ? 1 : 0.5} />
            ))}
          </Svg>
          {BARS.map((i) => (
            <Bar key={i} i={i} dist={dist} w={world} />
          ))}
          <Animated.View style={[styles.free, foe]}>
            <Image source={FOES[level].img} style={{ width: F, height: F, opacity: foeHurt ? 0 : 1 }} contentFit="contain" />
            <Image source={FOES[level].hurt} style={[StyleSheet.absoluteFill, { opacity: foeHurt ? 1 : 0 }]} contentFit="contain" />
          </Animated.View>
          {shown.map((i) => (
            <Flying key={i.id} item={i} dist={dist} hits={hits} w={world} text={i.kind === 'gate' ? String(questions[i.q].options[i.lane + 1]) : undefined} state={i.kind !== 'gate' || answers[i.q] === null ? 'blue' : i.lane === questions[i.q].right ? 'green' : answers[i.q] === i.lane ? 'red' : 'blue'} />
          ))}
          <Animated.View style={[styles.free, beam]}>
            <LinearGradient colors={['#FFFFFF', '#6FF2FF', 'rgba(37,180,255,0)']} style={styles.beam} />
          </Animated.View>
          <Animated.View style={[styles.free, shipStyle]}>
            <Image source={BACK[skin]} style={{ width: S, height: S }} contentFit="contain" />
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, styles.turbo, turbo]} />
        </Animated.View>

        {/* HUD */}
        <View style={[styles.hud, { paddingTop: Math.max(insets.top, 10) }]} pointerEvents="box-none">
          <View style={styles.row} pointerEvents="box-none">
            <IconButton icon={exitLabel === 'تخطي' ? 'skip' : 'back'} label={exitLabel} onPress={onExit} size={44} />
            <View style={styles.pill}>
              {[0, 1, 2].map((i) => (
                <Icon key={i} name="heart" size={26} style={{ opacity: i < hearts ? 1 : 0.18 }} />
              ))}
            </View>
            <View style={{ flex: 1 }} />
            <View style={styles.pill}>
              <Text style={styles.pillText}>{gems}</Text>
              <Icon name="crystal" size={26} />
            </View>
          </View>
          <View style={styles.track}>
            {questions.map((_, i) => (
              <View key={i} style={[styles.dot, answers[i] !== null && { backgroundColor: answers[i] === questions[i].right ? '#4DFF7A' : '#FF5A75' }, i === q && answers[i] === null && styles.dotOn]} />
            ))}
          </View>
          <View style={[styles.ask, last !== null && { borderColor: last === questions[q].right ? '#4DFF7A' : '#FF5A75' }]} accessibilityLabel={`السؤال ${questions[q].ask}`}>
            <LinearGradient colors={['rgba(60,72,190,0.95)', 'rgba(16,20,80,0.97)']} style={StyleSheet.absoluteFill} />
            <Text style={[styles.askText, { fontSize: W < 380 ? 32 : 38, lineHeight: W < 380 ? 46 : 54 }, last !== null && { color: last === questions[q].right ? '#9CFFB4' : '#FFE66B' }]}>{last === null ? questions[q].ask : questions[q].full}</Text>
          </View>
        </View>

        <View style={[styles.mid, { top: horizon + (floor - horizon) * 0.18 }]} pointerEvents="none">
          {count > 0 ? (
            <PopIn key={count} from={2.2}>
              <Title3D text={String(count)} size={110} color="#FFE66B" edge="#FF7A00" outline="#4A1200" />
            </PopIn>
          ) : count === 0 ? (
            <PopIn from={0.3}>
              <Title3D text="انطلق!" size={64} color="#9CFFB4" edge="#0FAE55" outline="#04351C" />
            </PopIn>
          ) : cheer && last !== null ? (
            <PopIn key={cheer.id}>
              <Title3D text={cheer.text} size={cheer.bad ? 38 : 48} color={cheer.bad ? '#FFFFFF' : '#FFE66B'} edge={cheer.bad ? '#FF4560' : '#FF7A00'} outline="#4A1200" />
            </PopIn>
          ) : null}
        </View>
        {count >= 0 ? (
          <View style={[styles.how, { top: floor - S * 0.62 - 62 }]} pointerEvents="none">
            <Icon name="back" size={26} style={{ transform: [{ scaleX: -1 }] }} />
            <Text style={styles.howText}>حرّك السفينة بإصبعك، وادخل بوابة الإجابة الصحيحة</Text>
            <Icon name="back" size={26} />
          </View>
        ) : null}
        <Text style={styles.sr} accessibilityLabel={`صحيح ${right}`} />
      </View>
    </GestureDetector>
  );
}

const BARS = [0, 1, 2, 3, 4, 5, 6, 7];
const STARS = Array.from({ length: 20 }, (_, i) => {
  const a = i * 2.399, r = 1.8 + ((i * 7) % 10) / 3.4;
  return { x: Math.cos(a) * r, y: -Math.abs(Math.sin(a)) * r * 0.75 + 0.5, o: (i * 5.3) % 26, c: i % 4 ? '#FFFFFF' : '#8CF0FF' };
});

const Star = memo(function Star({ s, dist, boost, w }: { s: (typeof STARS)[number]; dist: SharedValue<number>; boost: SharedValue<number>; w: World }) {
  const st = useAnimatedStyle(() => {
    const z = 26 - ((dist.get() * 1.3 + s.o) % 26) - 1.6, p = persp(z);
    return {
      opacity: interpolate(z, [-1.6, 0, 18, 24.4], [0, 1, 0.8, 0]),
      transform: [{ translateX: w.cx + s.x * w.lane * p }, { translateY: w.horizon + s.y * w.lane * 1.6 * p }, { rotate: `${Math.atan2(s.y * 1.6, s.x)}rad` }, { scaleX: p * (5 + boost.get() * 26) }, { scaleY: 0.4 + p }],
    };
  });
  return <Animated.View style={[styles.star, { backgroundColor: s.c }, st]} />;
});

/** light strips running towards the player */
const Bar = memo(function Bar({ i, dist, w }: { i: number; dist: SharedValue<number>; w: World }) {
  const full = w.lane * 3;
  const st = useAnimatedStyle(() => {
    const z = i * 4 - (dist.get() % 4) - 1.5, p = persp(z);
    return {
      opacity: interpolate(z, [-1.5, 2, 20, 30], [0.75, 0.6, 0.22, 0]),
      transform: [{ translateX: w.cx - full / 2 }, { translateY: w.horizon + (w.floor - w.horizon) * p }, { scaleX: p }, { scaleY: p }],
    };
  });
  return <Animated.View style={[styles.free, { width: full, height: 5, backgroundColor: '#8CF0FF', borderRadius: 3 }, st]} />;
});

const Flying = memo(function Flying({ item, dist, hits, w, text, state }: { item: Item; dist: SharedValue<number>; hits: SharedValue<Record<number, number>>; w: World; text?: string; state: 'blue' | 'green' | 'red' }) {
  const gate = item.kind === 'gate', size = w.lane * (gate ? 1.1 : item.kind === 'rock' ? 0.86 : 0.46);
  const { d, lane, id } = item, spin = item.kind === 'rock' ? (id % 2 ? 70 : -55) : 0;
  const st = useAnimatedStyle(() => {
    const z = d - dist.get(), p = persp(z);
    const off = z > 34 || z < -2 || (!!hits.get()[id]);
    return {
      opacity: off ? 0 : interpolate(z, [-2, -0.6, 26, 34], [0, 1, 1, 0]),
      transform: [
        { translateX: w.cx + lane * w.lane * p - size / 2 },
        { translateY: w.horizon + (w.floor - w.horizon) * p - size * 0.5 - (gate ? size * 0.16 * p : 0) },
        { scale: p },
        { rotate: `${spin * dist.get() * 0.12}deg` },
      ],
    };
  });
  return (
    <Animated.View style={[styles.free, styles.center, { width: size, height: size }, st]}>
      {gate ? (
        (['blue', 'green', 'red'] as const).map((c) => <Image key={c} source={PORTAL[c]} style={[StyleSheet.absoluteFill, { opacity: state === c ? 1 : 0 }]} contentFit="contain" />)
      ) : (
        <Image source={item.kind === 'rock' ? ROCKS[item.rock - 1] : GEM} style={{ width: size, height: size }} contentFit="contain" />
      )}
      {text ? <Text style={[styles.gateText, { fontSize: size * (text.length > 2 ? 0.33 : 0.43), lineHeight: size * 0.6 }]}>{text}</Text> : null}
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0B0630', overflow: 'hidden' },
  free: { position: 'absolute', left: 0, top: 0 },
  center: { alignItems: 'center', justifyContent: 'center' },
  star: { position: 'absolute', left: 0, top: 0, width: 5, height: 3, borderRadius: 2 },
  beam: { width: 28, height: 80, borderRadius: 14 },
  turbo: { borderWidth: 12, borderColor: 'rgba(140,240,255,0.5)' },
  hud: { position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: 12, gap: 6, alignItems: 'center' },
  row: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, width: '100%', maxWidth: 720 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 3, height: 38, borderRadius: 19, paddingHorizontal: 9, backgroundColor: 'rgba(14,18,72,0.85)', borderWidth: 2, borderColor: '#5FD4F4' },
  pillText: { fontFamily: fonts.black, color: '#FFFFFF', fontSize: 19, lineHeight: 28, minWidth: 20, textAlign: 'center' },
  track: { flexDirection: 'row', gap: 7 },
  dot: { width: 14, height: 14, borderRadius: 7, backgroundColor: 'rgba(255,255,255,0.22)', borderWidth: 2, borderColor: 'rgba(255,255,255,0.6)' },
  dotOn: { backgroundColor: '#FFE66B', transform: [{ scale: 1.3 }] },
  ask: { borderRadius: 24, borderWidth: 4, borderColor: '#FFE66B', overflow: 'hidden', paddingHorizontal: 26, minWidth: 230, alignItems: 'center' },
  askText: { fontFamily: fonts.black, color: '#FFFFFF', writingDirection: 'ltr', textAlign: 'center' },
  gateText: { fontFamily: fonts.black, color: '#FFFFFF', textAlign: 'center', textShadowColor: '#041A52', textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 3 },
  mid: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  how: { position: 'absolute', alignSelf: 'center', maxWidth: '94%', flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(14,18,72,0.9)', borderWidth: 2, borderColor: '#FFE66B', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 },
  howText: { flexShrink: 1, fontFamily: fonts.black, color: '#FFFFFF', fontSize: 16, lineHeight: 24, textAlign: 'center' },
  sr: { position: 'absolute', width: 1, height: 1, opacity: 0 },
});
