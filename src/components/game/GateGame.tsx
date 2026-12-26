import { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { Image } from 'expo-image';
import Svg, { Text as SvgText } from 'react-native-svg';
import { feedbackFor } from '@/src/hints/hintEngine';
import { useStepHints } from '@/src/hints/useStepHints';
import { colors, radii } from '@/src/theme/colors';
import { fonts } from '@/src/theme/typography';
import { Button } from '../ui/Button';
import { Feedback, type Tone } from '../ui/Feedback';
import { Gloss, Panel } from '../ui/Gloss';
import { BattleHud } from '@/src/battle/BattleHud';
import { useRoom } from '@/src/components/ui/useRoom';
import { HelpButton } from '../ui/HelpButton';
import { Ship } from '../ui/Art';
import { LiveSky } from '../ui/SpaceBackground';
import { Screen } from '../ui/Screen';
import { BlockArrow } from './Bars';

type Props = {
  /** a × b = the ship's energy units */
  a: number;
  b: number;
  onBack: () => void;
  onSuccess: () => void;
  /** solution was shown → same question with new numbers */
  onRetry: () => void;
};

const DOOR_L = require('../../../assets/art/gate-left.webp');
const DOOR_R = require('../../../assets/art/gate-right.webp');

const LETTERS = ['أ', 'ب', 'ج', 'د'];
/** only (د) is right; hint 2 leaves (ب، د) lit */
const ANSWER = 3;
const LIT = [1, 3];

/** Scenario screen 8 – the door between phase 1 and phase 2: inverse of multiplication */
export function GateGame({ a, b, onBack, onSuccess, onRetry }: Props) {
  const c = a * b;
  const options = [`${a} ÷ ${b} = ${c}`, `${c} × ${b} = ${a}`, `${b} ÷ ${a} = ${c}`, `${c} ÷ ${a} = ${b}`];
  const { hints, mode, wrong, correct, help, helpOn } = useStepHints('prep');
  const { width: winW, short } = useRoom();
  const [state, setState] = useState<'ask' | 'open' | 'solved'>('ask');
  const [last, setLast] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ text: string; tone: Tone }>({
    text: `شحنا السفينة بـ ${c} وحدة طاقة (${a} × ${b}). عشان نفتح باب الخروج لازم نعكس العملية!`,
    tone: 'info',
  });
  const door = useState(() => new Animated.Value(0))[0];

  useEffect(() => {
    if (state === 'open') Animated.timing(door, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }).start();
  }, [state, door]);

  function pick(i: number) {
    if (state !== 'ask') return;
    setLast(i);
    if (i === ANSWER) {
      correct();
      setState('open');
      setMsg({ text: 'ممتاز! الباب اتفتح، يلا للمرحلة اللي بعدها ', tone: 'success' });
      return;
    }
    const h = wrong();
    if (h.solved) setState('solved');
    setMsg({ text: feedbackFor(h, mode), tone: h.solved ? 'error' : h.shown > 0 ? 'hint' : 'error' });
  }

  const narrowed = state === 'ask' && hints.shown >= 2;

  return (
    <Screen
      scroll
      bg="engine"
      header={
        <BattleHud
            title="بوابة الانتقال"
            onBack={onBack}
            foe={'prep'}
            hp={state === 'open' ? 0.55 : 0.65}
            left={mode === 'on_demand' ? <HelpButton enabled={helpOn} onPress={() => setMsg({ text: feedbackFor(help(), mode), tone: 'hint' })} /> : null}
          />
      }
    >
      <View style={[styles.gate, short && { height: 128 }]}>
        <LiveSky w={540} h={190} />
        <View style={styles.behind}>
          <Ship size={short ? 84 : 118} />
          <Text style={styles.behindText}>الباب اتفتح!</Text>
        </View>
        {[-1, 1].map((side) => (
          <Animated.View
            key={side}
            style={[
              styles.door,
              side < 0 ? styles.doorLeft : styles.doorRight,
              { transform: [{ translateX: door.interpolate({ inputRange: [0, 1], outputRange: [0, side * 300] }) }] },
            ]}
          >
            <Image source={side < 0 ? DOOR_L : DOOR_R} style={StyleSheet.absoluteFill} contentFit="fill" />
          </Animated.View>
        ))}
        {state !== 'open' ? (
          <View style={styles.lamp}>
            {hints.shown >= 1 && state === 'ask' ? (
              <InverseArrow a={a} b={b} />
            ) : (
              <Text style={styles.lampText}>{`${a} × ${b} = ${c}`}</Text>
            )}
          </View>
        ) : null}
      </View>

      <Panel light bodyStyle={styles.qCard}>
        <Text style={[styles.q, short && { fontSize: 16, lineHeight: 24 }]}>
          أي من التعبيرات التالية يوضح بشكل صحيح «العلاقة العكسية» بين الضرب والقسمة إذا علمت أن:
        </Text>
        <Text style={styles.given}>{`${a} × ${b} = ${c}`}</Text>
        <View style={styles.options}>
          {options.map((o, i) => {
            const right = state !== 'ask' && i === ANSWER;
            const dim = (narrowed && !LIT.includes(i)) || (state !== 'ask' && i !== ANSWER);
            return (
              <Pressable
                key={o}
                onPress={() => pick(i)}
                disabled={state !== 'ask' || dim}
                accessibilityRole="button"
                accessibilityLabel={`${LETTERS[i]}: ${o}`}
                style={[styles.option, dim && { opacity: 0.25 }]}
              >
                {({ pressed }) => (
                  <Gloss
                    tone={right || (narrowed && LIT.includes(i)) ? 'mint' : state === 'ask' && !narrowed && last === i ? 'coral' : 'white'}
                    radius={18}
                    pressed={pressed}
                    faceStyle={styles.optionFace}
                  >
                <Text style={[styles.optionText, winW < 350 && { fontSize: 17 }]}>{o}</Text>
                <Text style={styles.letter}>{LETTERS[i]}</Text>
                  </Gloss>
                )}
              </Pressable>
            );
          })}
        </View>
      </Panel>

      <View style={{ marginVertical: 12 }}>
        <Feedback message={msg.text} tone={msg.tone} compact={short} />
      </View>

      {state === 'open' ? <Button title="انتقل للمرحلة الثانية" icon="🚀" variant="success" onPress={onSuccess} /> : null}
      {state === 'solved' ? <Button title="كرر المغامرة بأرقام جديدة" icon="🔁" onPress={onRetry} /> : null}
    </Screen>
  );
}

/** Hint 1: the multiplication with a curved arrow going back from the result to the first number */
function InverseArrow({ a, b }: { a: number; b: number }) {
  const parts: [string, number][] = [
    [String(a), 32],
    ['×', 74],
    [String(b), 116],
    ['=', 158],
    [String(a * b), 206],
  ];
  return (
    <Svg width={240} height={98} style={styles.hintBack}>
      {parts.map(([t, x]) => (
        <SvgText key={x} fontFamily="BalooBhaijaan2_800ExtraBold" x={x} y={88} fontSize={30} fontWeight="bold" fill="#FFFFFF" textAnchor="middle">
          {t}
        </SvgText>
      ))}
      <BlockArrow d="M 206 56 C 200 2 38 2 32 42" tips={[{ x: 32, y: 60, dir: 'down' }]} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  gate: { height: 172, borderRadius: 26, overflow: 'hidden', borderWidth: 6, borderColor: '#8FA0F5', marginBottom: 12, backgroundColor: '#0B1030' },
  behind: { ...StyleSheet.absoluteFill, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 8 },
  behindText: { fontFamily: fonts.black, color: colors.sun, fontSize: 28 },
  door: { position: 'absolute', top: 0, bottom: 0, width: '50%' },
  doorLeft: { left: 0 },
  doorRight: { right: 0 },
  lamp: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  hintBack: { backgroundColor: 'rgba(8,12,48,0.88)', borderRadius: 18 },
  lampText: {
    fontFamily: fonts.black,
    color: colors.white,
    fontSize: 32,
    lineHeight: 48,
    paddingHorizontal: 18,
    borderRadius: radii.md,
    backgroundColor: 'rgba(10,14,40,0.75)',
    overflow: 'hidden',
  },
  qCard: { padding: 12, gap: 6 },
  q: { fontFamily: fonts.bold, color: colors.ink, fontSize: 16, lineHeight: 27, textAlign: 'center', writingDirection: 'rtl' },
  given: { fontFamily: fonts.black, color: colors.grapeDeep, fontSize: 24, lineHeight: 36, textAlign: 'center' },
  options: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 10 },
  option: { width: '47%', flexGrow: 1 },
  optionFace: { flexDirection: 'row', justifyContent: 'space-between', gap: 6, minHeight: 58, paddingHorizontal: 10 },
  optionText: { flex: 1, fontFamily: fonts.black, fontSize: 21, lineHeight: 31, color: colors.ink, textAlign: 'center' },
  letter: { fontFamily: fonts.black, fontSize: 16, color: colors.inkSoft },
});
