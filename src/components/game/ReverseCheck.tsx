import { useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';
import { ROLE_LABELS, ROLE_ORDER, roleValue, type CardRole, type Phase1Problem } from '@/src/data/problems/prep';
import { feedbackFor } from '@/src/hints/hintEngine';
import { useStepHints } from '@/src/hints/useStepHints';
import { playSound } from '@/src/sound/sounds';
import { colors, radii } from '@/src/theme/colors';
import { fonts } from '@/src/theme/typography';
import { Button } from '../ui/Button';
import { Feedback, type Tone } from '../ui/Feedback';
import { Gloss } from '../ui/Gloss';
import { BattleHud } from '@/src/battle/BattleHud';
import { HelpButton } from '../ui/HelpButton';
import { Screen } from '../ui/Screen';
import { BlockArrow } from './Bars';
import { DndProvider, Draggable, DropZone } from './DragDrop';

type Slots = [CardRole | null, CardRole | null, CardRole | null, CardRole | null];
const EMPTY: Slots = [null, null, null, null];
const SOLUTION: Slots = ['divisor', 'quotient', 'remainder', 'dividend'];
const SYMBOLS = ['(', '×', ') +', '='];

type Props = {
  problem: Phase1Problem;
  onBack: () => void;
  onSuccess: () => void;
  /** solution was shown → the level must be repeated with a new problem */
  onRetry: () => void;
};

/** Which slots hold a wrong card? The two factors may be swapped. */
function wrongSlots(s: Slots): number[] {
  const factor = (c: CardRole | null) => c === 'divisor' || c === 'quotient';
  return [0, 1, 2, 3].filter((i) => (i < 2 ? !factor(s[i]) : s[i] !== SOLUTION[i]));
}

/**
 * Scenario screen 22 – prove the division with the inverse operation:
 * (divisor × quotient) + remainder = dividend. Judged only when the button is pressed.
 */
export function ReverseCheck({ problem, onBack, onSuccess, onRetry }: Props) {
  const { width } = useWindowDimensions();
  const { hints, mode, wrong, correct, help, helpOn } = useStepHints('level1');
  const [deck] = useState(() => [...ROLE_ORDER].sort(() => Math.random() - 0.5));
  const [slots, setSlots] = useState<Slots>(EMPTY);
  const [state, setState] = useState<'play' | 'ok' | 'solved'>('play');
  /** last wrong placement: which card, and which slot it was in */
  const [miss, setMiss] = useState<{ card: CardRole; slot: number } | null>(null);
  const [air, setAir] = useState<CardRole | null>(null);
  const [msg, setMsg] = useState<{ text: string; tone: Tone }>({
    text: 'قبل ما نشغّل المحرك، لازم نتأكد إن حلّنا صحيح! لو ضربنا المقسوم عليه في ناتج القسمة وأضفنا الباقي، لازم نرجع للمقسوم اللي بدأنا بيه!',
    tone: 'info',
  });
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, []);

  const tray = deck.filter((r) => !slots.includes(r));
  const full = tray.length === 0;

  function onDrop(card: CardRole, zone: string) {
    if (state !== 'play') return;
    const next = slots.map((c) => (c === card ? null : c)) as Slots;
    // a card already in that slot simply goes back to the board
    if (zone !== 'tray') next[Number(zone)] = card;
    setSlots(next);
  }

  function check() {
    if (!full || state !== 'play') return;
    const bad = wrongSlots(slots);
    if (bad.length === 0) {
      correct();
      playSound('win');
      setState('ok');
      setMsg({
        text: `ممتاز يا بطل! (${problem.divisor} × ${problem.quotient}) + ${problem.remainder} = ${problem.dividend} .. الضرب والقسمة صديقان، والمحرك الثاني جاهز للتشغيل!`,
        tone: 'success',
      });
      timers.current.push(setTimeout(onSuccess, 3500));
      return;
    }
    const h = wrong();
    setMiss({ card: slots[bad[0]]!, slot: bad[0] });
    if (h.solved) {
      setState('solved');
      setSlots(EMPTY);
      // the game moves the four cards into place one after the other
      SOLUTION.forEach((_, i) =>
        timers.current.push(setTimeout(() => setSlots(SOLUTION.map((c, j) => (j <= i ? c : null)) as Slots), 500 * (i + 1)))
      );
    } else {
      setSlots(slots.map((c, i) => (bad.includes(i) ? null : c)) as Slots);
    }
    setMsg({ text: feedbackFor(h, mode), tone: h.solved ? 'error' : h.shown > 0 ? 'hint' : 'error' });
  }

  // hint 2: light the missed slot and two cards (the right one + another), dim the rest
  const narrow = state === 'play' && hints.shown >= 2 && miss && slots[miss.slot] === null ? miss.slot : null;
  const right = narrow === null ? null : narrow < 2 ? (tray.find((c) => c === 'divisor' || c === 'quotient') ?? null) : SOLUTION[narrow];
  const lit = right ? new Set<CardRole>([right, ...tray.filter((c) => c !== right).slice(0, 1)]) : null;
  const ok = state === 'ok';

  const card = (role: CardRole, inSlot: boolean) => (
    <Draggable key={role} item={role} disabled={state !== 'play' || (!inSlot && !!lit && !lit.has(role))}>
      {({ selected, dragging: up }) => (
        <Gloss
          tone={!inSlot && lit?.has(role) ? 'mint' : selected ? 'sun' : 'grape'}
          radius={inSlot ? 10 : 18}
          depth={inSlot ? 3 : 6}
          style={[inSlot ? styles.cardSmall : styles.card, !inSlot && lit && !lit.has(role) && { opacity: 0.25 }, up && styles.cardUp]}
          faceStyle={{ paddingVertical: inSlot ? 0 : 3 }}
        >
          <Text style={[styles.cardName, inSlot && { fontSize: 10, lineHeight: 18 }]} numberOfLines={1} adjustsFontSizeToFit>
            {ROLE_LABELS[role]}
          </Text>
          <Text style={[styles.cardValue, inSlot && { fontSize: 17, lineHeight: 26 }]}>{roleValue(problem, role)}</Text>
        </Gloss>
      )}
    </Draggable>
  );

  return (
    <DndProvider<CardRole> onDrop={onDrop} onDragChange={(_on, item) => setAir(item)}>
      <Screen
        scroll
        bg="engine"
        scrollEnabled={!air}
        header={
          <BattleHud
            title="التحقق العكسي"
            onBack={onBack}
            foe={'level1'}
            hp={ok ? 0 : 0.2}
            left={mode === 'on_demand' ? <HelpButton enabled={helpOn} onPress={() => setMsg({ text: feedbackFor(help(), mode), tone: 'hint' })} /> : null}
          />
        }
      >
        <View style={styles.engine}>
          <View style={styles.lights}>
            <View style={[styles.light, { backgroundColor: ok ? '#3A1F2C' : '#FF4D5E' }, !ok && styles.lightOn]} />
            <View style={[styles.light, { backgroundColor: ok ? '#34D67B' : '#16382B' }, ok && styles.lightOn]} />
          </View>
          <View>
            <Text style={styles.engineTitle}>ENGINE CHECK</Text>
            <Text style={styles.engineSub}>{ok ? 'المحرك 2: جاهز للتشغيل' : 'المحرك 2: بانتظار التحقق'}</Text>
          </View>
        </View>

        <View style={styles.done}>
          <Text style={styles.doneText}>{`${problem.dividend} ÷ ${problem.divisor} = ${problem.quotient}`}</Text>
          <Text style={styles.rem} numberOfLines={1}>{`الباقي ${problem.remainder}`}</Text>
        </View>

        <Text style={styles.heading}>تحقق من حلّك بالعملية العكسية!</Text>
        <View style={[styles.eq, { zIndex: air && slots.includes(air) ? 20 : 1 }]}>
          {slots.map((c, i) => (
            <View key={i} style={[styles.eqPart, { zIndex: air && c === air ? 20 : 1 }]}>
              <Text style={styles.sym}>{SYMBOLS[i]}</Text>
              <DropZone id={String(i)} holdsCards disabled={state !== 'play'} style={{ flex: 1 }}>
                {({ hovered, armed }) => (
                  <View
                    style={[
                      styles.slot,
                      armed && !c && styles.slotArmed,
                      hovered && styles.slotHover,
                      narrow === i && styles.slotLit,
                      (ok || (state === 'solved' && c)) && styles.slotOk,
                    ]}
                  >
                    {c ? card(c, true) : <Text style={styles.slotQ}>؟</Text>}
                  </View>
                )}
              </DropZone>
            </View>
          ))}
        </View>

        {state === 'play' ? (
          <DropZone id="tray" holdsCards style={[styles.tray, { zIndex: air && !slots.includes(air) ? 20 : 1 }]}>
            {() => (
              <>
                <Text style={styles.trayTitle}>لوحة البطاقات</Text>
                <View style={styles.cards}>{tray.map((r) => card(r, false))}</View>
              </>
            )}
          </DropZone>
        ) : null}

        {state === 'play' ? (
          <Button title="تحقق من المعادلة" icon="🔍" variant="success" disabled={!full} onPress={check} style={{ marginTop: 12 }} />
        ) : null}
        {state === 'solved' ? <Button title="كرر المغامرة بمسألة جديدة" icon="🔁" onPress={onRetry} style={{ marginTop: 12 }} /> : null}

        <View style={{ marginVertical: 12 }}>
          <Feedback message={msg.text} tone={msg.tone} />
        </View>

        {state === 'play' && hints.shown >= 1 && miss ? <LinkHint problem={problem} card={miss.card} width={Math.min(width, 560) - 60} /> : null}
      </Screen>
    </DndProvider>
  );
}

/** Hint 1 (bottom of the screen): coloured arrow from the solved problem to the card's place in the equation */
function LinkHint({ problem, card, width: w }: { problem: Phase1Problem; card: CardRole; width: number }) {
  const at = (f: number) => w * f;
  const top: Record<CardRole, number> = { dividend: 0.12, divisor: 0.35, quotient: 0.57, remainder: 0.85 };
  const box = [0.13, 0.36, 0.61, 0.88];
  const to = card === 'dividend' ? at(box[3]) : card === 'remainder' ? at(box[2]) : at((box[0] + box[1]) / 2);
  const from = at(top[card]);
  const [color, note] =
    card === 'dividend'
      ? ['#FFE600', 'ارجع للعدد الذي بدأنا به']
      : card === 'remainder'
        ? ['#4ADE80', 'يُضاف في النهاية']
        : ['#4F9BD9', 'هنا نضرب عددين'];
  const label = (x: number, y: number, t: string, size = 20) => (
    <SvgText key={`${x}-${y}`} fontFamily="BalooBhaijaan2_800ExtraBold" x={x} y={y} fontSize={size} fontWeight="bold" fill={colors.ink} textAnchor="middle">
      {t}
    </SvgText>
  );
  return (
    <View style={styles.hint}>
      <Svg width={w} height={136}>
        {label(from, 24, String(roleValue(problem, card)), 24)}
        {(Object.keys(top) as CardRole[]).filter((r) => r !== card).map((r) => label(at(top[r]), 24, String(roleValue(problem, r))))}
        {label(at(0.235), 24, '÷')}
        {label(at(0.46), 24, '=')}
        {label(at(0.71), 24, '،')}
        {box.map((f, i) => {
          const on = card === 'dividend' ? i === 3 : card === 'remainder' ? i === 2 : i < 2;
          return <Rect key={f} x={at(f) - 22} y={96} width={44} height={34} rx={8} fill={on ? color : '#FFFFFF'} stroke={colors.ink} strokeWidth={2} />;
        })}
        {label(at(0.03), 121, '(', 24)}
        {label(at(0.245), 121, '×')}
        {label(at(0.455), 121, ')', 24)}
        {label(at(0.505), 121, '+')}
        {label(at(0.745), 121, '=')}
        <BlockArrow color={color} d={`M ${from} 32 C ${from} 62 ${to} 44 ${to} 78`} tips={[{ x: to, y: 94, dir: 'down' }]} />
      </Svg>
      <Text style={styles.hintNote}>{note}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  engine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0B1030',
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.sea,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginBottom: 10,
  },
  lights: { flexDirection: 'row', gap: 10 },
  light: { width: 24, height: 24, borderRadius: 12 },
  lightOn: { borderWidth: 3, borderColor: '#FFFFFF' },
  engineTitle: { fontFamily: fonts.black, color: colors.sea, fontSize: 16, textAlign: 'right' },
  engineSub: { fontFamily: fonts.bold, color: colors.white, fontSize: 13, textAlign: 'right' },
  done: { backgroundColor: '#F4F7FF', borderRadius: 24, borderWidth: 5, borderColor: '#8FA0F5', paddingVertical: 2, alignItems: 'center', marginBottom: 10 },
  doneText: { fontFamily: fonts.black, color: colors.ink, fontSize: 26, lineHeight: 40 },
  rem: { fontFamily: fonts.black, color: colors.mintDeep, fontSize: 14 },
  heading: { fontFamily: fonts.black, color: colors.sun, fontSize: 21, lineHeight: 32, textAlign: 'center', marginBottom: 4 },
  eq: { flexDirection: 'row', backgroundColor: '#F4F7FF', borderRadius: 24, borderWidth: 6, borderColor: '#8FA0F5', paddingVertical: 10, paddingHorizontal: 4, gap: 2 },
  eqPart: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 2 },
  sym: { fontFamily: fonts.black, color: colors.ink, fontSize: 19 },
  slot: {
    height: 62,
    borderRadius: radii.sm,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.sunDeep,
    backgroundColor: colors.sunSoft,
    justifyContent: 'center',
  },
  slotArmed: { borderColor: colors.grape, backgroundColor: colors.grapeSoft },
  slotHover: { borderStyle: 'solid', borderColor: colors.grapeDeep, backgroundColor: '#D9CCFF' },
  slotLit: { borderStyle: 'solid', borderColor: colors.mintDeep, backgroundColor: '#BBF7D0' },
  slotOk: { borderStyle: 'solid', borderColor: colors.mintDeep, backgroundColor: colors.mint },
  slotQ: { fontFamily: fonts.black, color: colors.sunDeep, fontSize: 22, textAlign: 'center' },
  tray: { marginTop: 12, minHeight: 110, padding: 10, borderRadius: radii.lg, backgroundColor: 'rgba(17,23,72,0.85)', borderWidth: 4, borderColor: '#7383DA' },
  trayTitle: { fontFamily: fonts.black, color: colors.white, fontSize: 15, textAlign: 'center', marginBottom: 8 },
  cards: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  card: { width: 140 },
  cardSmall: { width: '100%' },
  cardUp: { shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 12, shadowOffset: { width: 0, height: 8 } },
  cardName: { fontFamily: fonts.bold, color: colors.white, fontSize: 17, lineHeight: 25, textAlign: 'center' },
  cardValue: { fontFamily: fonts.black, color: colors.white, fontSize: 27, lineHeight: 38, textAlign: 'center' },
  hint: { backgroundColor: colors.sunSoft, borderRadius: radii.lg, borderWidth: 2, borderColor: colors.sun, padding: 12, alignItems: 'center', gap: 4 },
  hintNote: { fontFamily: fonts.black, color: '#7A4B00', fontSize: 16, lineHeight: 26, textAlign: 'center' },
});
