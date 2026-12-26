import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { FOES } from '@/src/battle/foes';
import { Float, Planet, PopIn, Robot, Ship } from '@/src/components/ui/Art';
import { Button, IconButton } from '@/src/components/ui/Button';
import { Feedback } from '@/src/components/ui/Feedback';
import { CrystalCounter } from '@/src/components/ui/GameHud';
import { Gloss, type GlossTone } from '@/src/components/ui/Gloss';
import { Icon, type IconName } from '@/src/components/ui/Icon';
import { Screen } from '@/src/components/ui/Screen';
import { StarsProgress } from '@/src/components/ui/StarsProgress';
import { playSound } from '@/src/sound/sounds';
import type { LevelId } from '@/src/storage/progress';
import { FLIGHT_FUEL, isUnlocked, MAX_FUEL, START_FUEL, starsOf, useGameStore, useStudent } from '@/src/store/gameStore';
import { fonts } from '@/src/theme/typography';

const LEVELS: { id: LevelId; name: string; skill: string; tone: GlossTone }[] = [
  { id: 'prep', name: 'المستوى التمهيدي', skill: 'نموذج مساحة المستطيل', tone: 'peach' },
  { id: 'level1', name: 'المستوى الأول', skill: 'القسمة على رقم واحد', tone: 'sea' },
  { id: 'level2', name: 'المستوى الثاني', skill: 'القسمة على رقمين', tone: 'grape' },
];

/** 1.4 Level map: a flight path between 3 planets; the next one opens only after the star of the current one */
export default function MapScreen() {
  const router = useRouter();
  const student = useStudent();
  const { width, height } = useWindowDimensions();
  const [msg, setMsg] = useState<string | null>(null);
  const burnFuel = useGameStore((s) => s.burnFuel);
  const toggleMusic = useGameStore((s) => s.toggleMusic);
  const musicOff = useGameStore((s) => !!s.save.musicOff);
  const insets = useSafeInsets();
  if (!student) return null;

  const wide = width >= 820;
  const stars = starsOf(student);
  const current = LEVELS.find((l) => !student.completed[l.id]) ?? null;
  const fuel = student.fuel ?? START_FUEL;
  const small = height < 720;
  const tablet = !wide && width >= 700;
  const W = Math.min(width, wide ? 1040 : tablet ? 700 : 560) - 28;
  // everything fits on one screen: the three planets share what the header and the dock leave
  const free = height - insets - (wide ? 236 : small ? 296 : 306);
  const rowH = wide ? Math.max(170, Math.min(400, free - 20)) : Math.max(98, Math.min(tablet ? 280 : 210, free / 3));
  const size = wide ? Math.min(230, rowH * 0.62) : Math.min(rowH * 1.02, W * 0.46, tablet ? 270 : 200);
  // planet centres: a winding path on phones, a wave from right to left on wide screens
  const at = (i: number) =>
    wide ? { x: W * [0.84, 0.5, 0.16][i], y: size / 2 + [30, 0, 30][i] } : { x: i % 2 ? size / 2 + 2 : W - size / 2 - 2, y: rowH * (i + 0.5) };
  const H = wide ? rowH : rowH * 3;

  const openLevel = (id: LevelId) => {
    if (!isUnlocked(student, id)) {
      playSound('wrong');
      setMsg('هذا الكوكب مغلق. أكمل الكوكب السابق واحصل على نجمته لفتحه!');
      return;
    }
    playSound('tap');
    router.replace(`/${id}/video`);
  };
  const race = () => {
    if (burnFuel()) return router.replace({ pathname: '/fly', params: { to: current?.id ?? 'level2' } });
    playSound('wrong');
    setMsg(`الوقود لا يكفي! كل إجابة صحيحة تملأ وحدة وقود، والسباق يحتاج ${FLIGHT_FUEL}.`);
  };

  return (
    <Screen
      scroll
      maxWidth={wide ? 1040 : tablet ? 700 : 560}
      header={
        <View style={styles.header}>
          {/* long-press (teacher only) opens the teacher panel */}
          <Pressable style={styles.hero} onLongPress={() => router.push('/teacher')} delayLongPress={1200} accessibilityLabel="القائد البطل">
            <View style={styles.face}>
              <Robot size={58} />
            </View>
            <View>
              <Text style={[styles.heroName, width < 380 && { fontSize: 15 }]}>القائد البطل</Text>
              <View style={styles.xp}>
                <Icon name="bolt" size={17} />
                <Text style={styles.xpText}>{`${student.xp} XP`}</Text>
              </View>
            </View>
          </Pressable>
          <View style={{ flex: 1 }} />
          <CrystalCounter />
          <IconButton icon={musicOff ? 'musicOff' : 'music'} label={musicOff ? 'تشغيل الموسيقى' : 'إيقاف الموسيقى'} onPress={toggleMusic} size={42} tone="grape" />
        </View>
      }
      footer={
        <View style={wide ? styles.oneRow : { gap: small ? 6 : 9 }}>
          <View style={[styles.dock, wide && { flex: 1.1, paddingTop: 0 }]}>
            <Dock icon="flag" title="سباق النجوم" tone="pink" label="سباق النجوم" onPress={race} dim={fuel < FLIGHT_FUEL}>
              <View style={styles.tank}>
                <View style={[styles.tankFill, { width: `${(fuel / MAX_FUEL) * 100}%` }]} />
                <Text style={styles.tankText}>{`${fuel} / ${MAX_FUEL}`}</Text>
                <Icon name="fuel" size={24} style={{ position: 'absolute', right: -9 }} />
              </View>
            </Dock>
            <Dock icon="ship" title="ورشة السفن" tone="grape" label="ورشة السفن" onPress={() => router.push('/garage')}>
              <Text style={styles.dockSub}>غيّر سفينتك</Text>
            </Dock>
          </View>
          {current ? (
  <Button title="اضغط لمشاهدة فيديو المستوى" icon="🎬" style={wide ? { flex: 1 } : undefined} onPress={() => router.replace(`/${current.id}/video`)} />
          ) : (
  <Button title="شاهد انطلاق سفينتك" icon="🚀" variant="success" style={wide ? { flex: 1 } : undefined} onPress={() => router.replace('/finale')} />
          )}
        </View>
      }
    >
      <View style={[styles.progress, wide && { maxWidth: 520, alignSelf: 'center', width: '100%' }]}>
        <StarsProgress stars={stars} compact />
      </View>
      {msg ? (
        <View style={{ marginBottom: 6 }}>
          <Feedback message={msg} tone="hint" />
        </View>
      ) : null}

      <View style={{ height: H }}>
        <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
          {[0, 1].map((i) => {
            const a = at(i), b = at(i + 1), open = isUnlocked(student, LEVELS[i + 1].id);
            const d = wide
              ? `M ${a.x} ${a.y} C ${a.x - 120} ${a.y + 110} ${b.x + 120} ${b.y + 130} ${b.x} ${b.y}`
              : `M ${a.x} ${a.y} C ${a.x} ${a.y + rowH * 0.75} ${b.x} ${b.y - rowH * 0.75} ${b.x} ${b.y}`;
            return [
              <Path key={`g${i}`} d={d} fill="none" stroke={open ? 'rgba(255,201,60,0.28)' : 'rgba(255,255,255,0.08)'} strokeWidth={20} strokeLinecap="round" />,
              <Path key={`d${i}`} d={d} fill="none" stroke={open ? '#FFE66B' : 'rgba(255,255,255,0.4)'} strokeWidth={6} strokeLinecap="round" strokeDasharray="2 17" />,
            ];
          })}
        </Svg>
        {LEVELS.map((lvl, i) => {
          const open = isUnlocked(student, lvl.id), done = student.completed[lvl.id], isCurrent = current?.id === lvl.id;
          const c = at(i), side = wide ? 'below' : i % 2 ? 'left' : 'right';
          return (
            <View key={lvl.id}>
              <Pressable
                onPress={() => openLevel(lvl.id)}
                accessibilityRole="button"
                accessibilityLabel={`${lvl.name}، ${open ? 'مفتوح' : 'مغلق'}`}
                style={({ pressed }) => [{ position: 'absolute', left: c.x - size / 2, top: c.y - size / 2, width: size, height: size, transform: [{ scale: pressed ? 0.94 : 1 }] }]}
              >
                <PopIn delay={i * 160}>
                  {isCurrent ? <View style={[styles.ring, { width: size * 0.92, height: size * 0.92, borderRadius: size, left: size * 0.04, top: size * 0.04 }]} /> : null}
                  <Float by={9} ms={1900 + i * 250}>
                    <Planet size={size} level={lvl.id} dim={!open} />
                    {/* the thief sits on his planet until he is beaten */}
                    {!done ? <Image source={FOES[lvl.id].img} style={{ position: 'absolute', width: size * 0.6, height: size * 0.6, left: size * 0.2, top: size * (open ? 0.18 : 0.14), opacity: open ? 1 : 0.55 }} contentFit="contain" /> : null}
                    {!open || done ? (
                      <View style={[styles.badge, !done && { justifyContent: 'flex-end' }]}>
                        <Icon name={done ? 'starSpin' : 'lock'} size={size * (done ? 0.5 : 0.32)} />
                      </View>
                    ) : null}
                  </Float>
                </PopIn>
              </Pressable>

              <View
                pointerEvents="box-none"
                style={[
                  styles.info,
                  side === 'below'
                    ? { left: c.x - 130, width: 260, top: c.y + size / 2 - 14 }
                    : { top: c.y - rowH / 2, height: rowH, justifyContent: 'center', width: W - size + 6, ...(side === 'right' ? { left: 0 } : { right: 0 }) },
                ]}
              >
                <Pressable onPress={() => openLevel(lvl.id)} accessible={false} style={{ width: '100%' }}>
                  <LinearGradient colors={open ? ['rgba(74,88,200,0.92)', 'rgba(28,32,104,0.94)'] : ['rgba(60,62,110,0.8)', 'rgba(26,27,66,0.85)']} style={[styles.plate, isCurrent && styles.plateOn]}>
                    <Text style={[styles.name, !open && { color: '#B9BDE6' }]}>{lvl.name}</Text>
                    <Text style={styles.skill}>{lvl.skill}</Text>
                  </LinearGradient>
                </Pressable>
                {open ? (
                  <Pressable
                    onPress={() => {
                      playSound('tap');
                      router.replace(`/bank/${lvl.id}`);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`بنك مسائل ${lvl.name}`}
                    style={{ marginTop: -5 }}
                  >
                    {({ pressed }) => (
                      <Gloss tone={lvl.tone} radius={16} depth={4} pressed={pressed} faceStyle={styles.bank}>
                        <Text style={styles.bankText}>بنك المسائل</Text>
                        <Icon name="chest" size={30} />
                      </Gloss>
                    )}
                  </Pressable>
                ) : null}
              </View>
              {isCurrent ? (
                <View pointerEvents="none" style={{ position: 'absolute', left: c.x + (side === 'right' ? -size * 0.66 : size * 0.2), top: c.y - size * (wide ? 0.62 : 0.6) }}>
                  <Float by={12} ms={1000}>
                    <Ship size={size * 0.42} />
                  </Float>
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
    </Screen>
  );
}

/** round-cornered game tile with its icon standing out of the top */
function Dock({ icon, title, tone, label, onPress, dim, children }: { icon: IconName; title: string; tone: GlossTone; label: string; onPress: () => void; dim?: boolean; children: ReactNode }) {
  const W0 = useWindowDimensions().width;
  const narrow = W0 < 380;
  return (
    <Pressable
      style={{ flex: 1 }}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        playSound('tap');
        onPress();
      }}
    >
      {({ pressed }) => (
        <View>
          <Gloss tone={tone} radius={20} depth={6} pressed={pressed} faceStyle={styles.dockFace}>
            <Text style={[styles.dockTitle, narrow && { fontSize: W0 < 350 ? 13 : 15 }]} numberOfLines={1}>
              {title}
            </Text>
            {children}
          </Gloss>
          <View pointerEvents="none" style={styles.dockIcon}>
            <Float by={dim ? 0 : 5} ms={900}>
              <Icon name={icon} size={62} />
            </Float>
          </View>
        </View>
      )}
    </Pressable>
  );
}

/** height taken by the notch and the gesture bar */
function useSafeInsets() {
  const i = useSafeAreaInsets();
  return Math.max(i.top, 10) + Math.max(i.bottom, 10);
}

const styles = StyleSheet.create({
  oneRow: { flexDirection: 'row-reverse', gap: 12, alignItems: 'flex-end' },
  dock: { flexDirection: 'row-reverse', gap: 10, paddingTop: 8 },
  dockFace: { minHeight: 56, paddingRight: 58, paddingLeft: 5, alignItems: 'stretch' },
  dockTitle: { fontFamily: fonts.black, color: '#FFFFFF', fontSize: 17, lineHeight: 25, textAlign: 'center', textShadowColor: 'rgba(40,0,60,0.75)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 1 },
  dockSub: { fontFamily: fonts.bold, color: '#FFFFFF', fontSize: 14, lineHeight: 20, textAlign: 'center' },
  dockIcon: { position: 'absolute', right: 1, bottom: 5 },
  tank: { height: 18, borderRadius: 9, backgroundColor: '#5A0A40', borderWidth: 2, borderColor: '#FFD6F1', justifyContent: 'center', marginRight: 6 },
  tankFill: { position: 'absolute', right: 0, top: 0, bottom: 0, borderRadius: 7, backgroundColor: '#FF9331' },
  tankText: { fontFamily: fonts.black, color: '#FFFFFF', fontSize: 12, lineHeight: 16, textAlign: 'center', writingDirection: 'ltr' },
  header: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, marginBottom: 6 },
  hero: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6 },
  face: { width: 54, height: 54, borderRadius: 27, backgroundColor: '#2B3390', borderWidth: 3, borderColor: '#FFC629', overflow: 'hidden', alignItems: 'center', paddingTop: 1 },
  heroName: { fontFamily: fonts.black, color: '#FFFFFF', fontSize: 18, lineHeight: 25, textAlign: 'right' },
  xp: { flexDirection: 'row-reverse', alignItems: 'center', gap: 2 },
  xpText: { fontFamily: fonts.bold, color: '#FFE66B', fontSize: 14, lineHeight: 20 },
  progress: { marginBottom: 6 },
  ring: { position: 'absolute', borderWidth: 4, borderColor: 'rgba(255,230,107,0.75)', backgroundColor: 'rgba(255,230,107,0.12)' },
  badge: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  info: { position: 'absolute', alignItems: 'center' },
  plate: { borderRadius: 20, borderWidth: 2.5, borderColor: '#7F90F0', paddingVertical: 5, paddingHorizontal: 8, alignItems: 'center' },
  plateOn: { borderColor: '#FFE66B' },
  name: { fontFamily: fonts.black, color: '#FFFFFF', fontSize: 20, lineHeight: 29, textAlign: 'center' },
  skill: { fontFamily: fonts.bold, color: '#CFE0FF', fontSize: 14, lineHeight: 20, textAlign: 'center' },
  bank: { flexDirection: 'row-reverse', gap: 5, paddingHorizontal: 12, minHeight: 38 },
  bankText: { fontFamily: fonts.black, color: '#FFFFFF', fontSize: 16, lineHeight: 24, textShadowColor: 'rgba(20,10,60,0.7)', textShadowOffset: { width: 0, height: 1.5 }, textShadowRadius: 1 },
});
