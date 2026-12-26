import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { feedbackFor, type StepHints } from '@/src/hints/hintEngine';
import { useStepHints } from '@/src/hints/useStepHints';
import { SCREENS, type CabinStep, type DivisionProblem } from '@/src/data/problems/division';
import { playSound } from '@/src/sound/sounds';
import type { StatKey } from '@/src/storage/progress';
import { colors, groupColors, radii } from '@/src/theme/colors';
import { fonts } from '@/src/theme/typography';
import { Confetti } from '../Celebration';
import { Button } from '../ui/Button';
import { Feedback, type Tone } from '../ui/Feedback';
import { Panel } from '../ui/Gloss';
import { BattleHud } from '@/src/battle/BattleHud';
import { foeOf } from '@/src/battle/foes';
import { useRoom } from '@/src/components/ui/useRoom';
import { HelpButton } from '../ui/HelpButton';
import { Screen } from '../ui/Screen';
import Svg from 'react-native-svg';
import { ArrowHead, Bars, BlockArrow } from './Bars';
import { Cabin, type CabinScreen } from './Cabin';
import { NumberPad } from './NumberPad';

type Pos = { c: number; s: CabinStep };

function stepsFor(p: DivisionProblem, c: number): CabinStep[] {
  const list: CabinStep[] = c === 0 ? ['start', 'divide', 'multiply', 'subtract'] : ['divide', 'multiply', 'subtract'];
  if (p.cycles[c].bringIdx !== null) list.push('bringDown');
  return list;
}

function expected(p: DivisionProblem, { c, s }: Pos): number {
  const cy = p.cycles[c];
  switch (s) {
    case 'start':
      return p.cycles[0].working;
    case 'divide':
      return cy.digit;
    case 'multiply':
      return cy.product;
    case 'subtract':
      return cy.remainder;
    default:
      return cy.bringDigit ?? 0;
  }
}

const ORDER: Record<CabinStep, number> = { start: 0, divide: 1, multiply: 2, subtract: 3, bringDown: 4 };
/** has step `s` of cycle `c` already been answered at position `pos`? */
const passed = (pos: Pos | null, c: number, s: CabinStep) =>
  pos === null || pos.c > c || (pos.c === c && ORDER[pos.s] > ORDER[s]);

type Props = {
  problem: DivisionProblem;
  stat: StatKey;
  title: string;
  subtitle?: string;
  twoDigit?: boolean;
  onBack: () => void;
  onSuccess: () => void;
  onRetry: () => void;
  successButton?: string;
  retryButton?: string;
};

/**
 * Levels 1 & 2: the ship cabin with 4 computer screens (اقسم، اضرب، اطرح، نزّل).
 * Screens light up step by step and turn bright green only when the problem reaches 0.
 */
export function CabinGame({
  problem,
  stat,
  title,
  subtitle,
  twoDigit,
  onBack,
  onSuccess,
  onRetry,
  successButton = 'استلم نجمتك ⭐',
  retryButton = 'كرر المغامرة بمسألة جديدة',
}: Props) {
  const { width, short } = useRoom();
  const [boardEnd, setBoardEnd] = useState(0);
  const wide = width >= 820;
  const { hints, mode, wrong, correct, help, helpOn } = useStepHints(stat);
  const [pos, setPos] = useState<Pos | null>({ c: 0, s: 'start' });
  const [input, setInput] = useState('');
  const [solved, setSolved] = useState(false);
  const [msg, setMsg] = useState<{ text: string; tone: Tone }>({
    text: twoDigit
      ? 'المقسوم عليه مكوّن من رقمين! من أين نبدأ القسمة؟'
      : 'مرحبًا بك في الكابينة! لنبدأ بشاشة «اقسم»',
    tone: 'info',
  });

  const finished = pos === null && !solved;
  const plan = problem.cycles.flatMap((_, c) => stepsFor(problem, c).map((s) => `${c}-${s}`));
  const progress = pos ? plan.indexOf(`${pos.c}-${pos.s}`) / plan.length : finished ? 1 : 0;
  const p = problem;

  function advance(from: Pos) {
    const list = stepsFor(p, from.c);
    const i = list.indexOf(from.s);
    if (i < list.length - 1) return { c: from.c, s: list[i + 1] } as Pos;
    if (from.c + 1 < p.cycles.length) return { c: from.c + 1, s: 'divide' } as Pos;
    return null;
  }

  // the "where do we start" hint is a colour sequence on the digits, not a narrowed keypad
  const hintText = (h: StepHints) => (pos?.s === 'start' && h.shown === 2 && !h.solved ? 'انظر إلى الألوان ثم حاول' : feedbackFor(h, mode));

  function submit() {
    if (!pos || solved) return;
    const val = Number(input);
    const exp = expected(p, pos);
    if (val === exp) {
      correct();
      const next = advance(pos);
      setInput('');
      setPos(next);
      setMsg({ text: successText(p, pos), tone: 'success' });
      if (next === null) playSound('win');
      return;
    }
    const h = wrong();
    setInput('');
    if (h.solved) {
      setSolved(true);
      setPos(null);
      setMsg({ text: 'لا بأس يا بطل! هذا هو الحل كاملًا 👀 شاهده جيدًا ثم كرر المغامرة بمسألة جديدة', tone: 'error' });
      return;
    }
    setMsg({ text: hintText(h), tone: h.shown > 0 ? 'hint' : 'error' });
  }

  const level = pos ? hints.shown : 0;
  const screenIdx = pos ? (pos.s === 'start' ? 0 : SCREENS.indexOf(pos.s as never)) : -1;

  const board = (
    <Cabin screens={screenStates(p, pos, screenIdx, finished)} tight={short && !wide} onBoard={setBoardEnd}>
      <LongDivision problem={p} pos={pos} solved={solved} hintLevel={level} twoDigit={twoDigit} input={input} />
    </Cabin>
  );

  const question = pos ? (
    <Panel light bodyStyle={styles.qCard}>
      <Text style={styles.qText}>{questionText(p, pos, twoDigit)}</Text>
      <View style={styles.answerBox}>
        <Text style={[styles.answerText, !input && { color: colors.inkMuted }]}>{input || '؟'}</Text>
      </View>
    </Panel>
  ) : null;

  const hintPanel =
    pos && level > 0 && hasPanel(pos, level) ? <HintPanel problem={p} pos={pos} level={level} width={Math.min(width, wide ? 520 : 560) - 64} /> : null;

  // hint 2: only 3 keys stay lit (the answer's digits + near ones)
  const litKeys = pos && level >= 2 && pos.s !== 'start' ? narrowKeys(expected(p, pos)) : null;
  const pad = pos ? <NumberPad value={input} onChange={setInput} onSubmit={submit} maxLength={4} lit={litKeys} compact={short && !wide} /> : null;

  const ending = (
    <>
      {finished ? (
        <View style={{ marginTop: 14, gap: 10 }}>
          <Text style={styles.fixed}>تم تصفير المسألة وإصلاح المحرك!</Text>
          <Button title={successButton} variant="success" onPress={onSuccess} />
        </View>
      ) : null}
      {solved ? <Button title={retryButton} icon="🔁" onPress={onRetry} style={{ marginTop: 14 }} /> : null}
    </>
  );

  return (
    <Screen
      bg="engine"
      scroll
      keepVisible={wide || !pos ? undefined : boardEnd + 8}
      maxWidth={wide ? 1000 : 560}
      footer={
        !wide && pos ? (
          <View style={{ gap: short ? 5 : 7 }}>
            {/* always on screen: the picture hint takes the place of the speech bubble */}
            {hintPanel ?? <Feedback message={msg.text} tone={msg.tone} compact={short} />}
            {question}
            {pad}
          </View>
        ) : undefined
      }
      header={
        <BattleHud
            title={title}
            onBack={onBack}
            foe={foeOf(stat)}
            hp={solved ? 1 : 1 - progress * (stat === 'level1' ? 0.8 : 1)}
            intro={true}
            left={mode === 'on_demand' ? <HelpButton enabled={helpOn} onPress={() => setMsg({ text: hintText(help()), tone: 'hint' })} /> : null}
          />
      }
    >
      {finished ? <Confetti /> : null}
      {wide ? (
        <View style={styles.wideRow}>
          <View style={{ flex: 1, gap: 12, borderRadius: radii.lg, overflow: 'hidden' }}>
            {board}
            {hintPanel}
          </View>
          <View style={{ width: 420, gap: 12 }}>
            <Feedback message={msg.text} tone={msg.tone} />
            {question}
            {pad}
            {ending}
          </View>
        </View>
      ) : (
        <View style={{ gap: 12 }}>
          {/* full-bleed: the cabin fills the phone from edge to edge */}
          <View style={{ marginHorizontal: -14 }}>{board}</View>
          {pos ? null : <Feedback message={msg.text} tone={msg.tone} />}
        </View>
      )}

      {wide ? null : ending}
    </Screen>
  );
}

/** The start and bring-down hints, and the × arrow of the first cycle, are drawn on the problem itself */
const hasPanel = (pos: Pos, level: number) =>
  pos.s === 'divide' || pos.s === 'subtract' || (pos.s === 'multiply' && (pos.c > 0 || level >= 2));

function narrowKeys(answer: number): Set<string> {
  const keys = new Set(String(answer).split(''));
  const base = Number(String(answer).slice(-1));
  for (const step of [1, -1, 2, -2, 3, -3, 4, -4]) {
    if (keys.size >= 3) break;
    const d = base + step;
    if (d >= 0 && d <= 9) keys.add(String(d));
  }
  return keys;
}

/* ---------------- texts ---------------- */

function questionText(p: DivisionProblem, pos: Pos, twoDigit?: boolean) {
  const cy = p.cycles[pos.c];
  switch (pos.s) {
    case 'start':
      return twoDigit
        ? 'حدد الرقم أو الرقمين للبدء!'
        : 'من أين نبدأ القسمة؟';
    case 'divide':
      return pos.c === 0 && !twoDigit
        ? `العدد ${p.divisor} يدخل في العدد اللي بدأت بيه كام مرة من غير ما الناتج يتجاوز العدد؟`
        : `كم مرة يدخل ${p.divisor} في ${cy.working}؟`;
    case 'multiply':
      return 'اضرب الرقم الذي وضعته في ناتج القسمة في المقسوم عليه!';
    case 'subtract':
      return 'اطرح لتعرف الباقي!';
    default:
      return 'نزّل الرقم التالي بجوار الباقي!';
  }
}

function successText(p: DivisionProblem, pos: Pos) {
  const cy = p.cycles[pos.c];
  switch (pos.s) {
    case 'start':
      return 'أحسنت! الآن نبدأ القسمة ➗';
    case 'divide':
      return `أحسنت! كتبنا ${cy.digit} في ناتج القسمة. انتقل لشاشة «اضرب» ✖️`;
    case 'multiply':
      return `ممتاز! ${cy.digit} × ${p.divisor} = ${cy.product}. انتقل لشاشة «اطرح» ➖`;
    case 'subtract':
      return cy.bringIdx === null
        ? `رائع! الباقي ${cy.remainder}، تم تصفير المسألة 🎉`
        : `رائع! الباقي ${cy.remainder}. انتقل لشاشة «نزّل» ⬇️`;
    default:
      return `أحسنت! تكوّن العدد الجديد ${cy.nextWorking}. نعود لشاشة «اقسم» ➗`;
  }
}

/* ---------------- 4 cabin screens ---------------- */

/** Dark at first, each finished step stays lit with its result, all green only at remainder 0 */
function screenStates(p: DivisionProblem, pos: Pos | null, active: number, allGreen: boolean): CabinScreen[] {
  if (allGreen) return SCREENS.map(() => ({ state: 'green', lines: ['✓', '0'] }));
  if (!pos) return SCREENS.map(() => ({ state: 'off' }));
  const cy = p.cycles[pos.c];
  const results = [
    [`${cy.working} ÷ ${p.divisor}`, `= ${cy.digit}`],
    [`${cy.digit} × ${p.divisor}`, `= ${cy.product}`],
    [`${cy.working} − ${cy.product}`, `= ${cy.remainder}`],
  ];
  return SCREENS.map((_, i) =>
    i === active ? { state: 'active', lines: ['؟'] } : i < active ? { state: 'done', lines: results[i] } : { state: 'off' }
  );
}

/* ---------------- Long division board ---------------- */

/** head-room above the problem for the × arrow */
const LINK_H = 36;

type CellStyle = 'normal' | 'prod' | 'active' | 'q' | 'glow' | 'used' | 'link' | 'arrow' | 'arrowEnd';

function LongDivision({
  problem: p,
  pos,
  solved,
  hintLevel,
  twoDigit,
  input,
}: {
  problem: DivisionProblem;
  pos: Pos | null;
  solved: boolean;
  hintLevel: number;
  twoDigit?: boolean;
  input: string;
}) {
  const { width } = useWindowDimensions();
  const n = p.digits.length;
  const cw = Math.max(34, Math.min(44, Math.floor((Math.min(width, 520) - 150) / n)));
  const [sweep, setSweep] = useState(0);

  const startHint = pos?.s === 'start' ? hintLevel : 0;
  useEffect(() => {
    if (startHint < 2) return;
    const id = setInterval(() => setSweep((v) => (v + 1) % (n + 2)), 550);
    return () => clearInterval(id);
  }, [startHint, n]);

  type R = { cells: (string | null)[]; styles: CellStyle[]; sign?: string; line?: boolean };
  const blank = (): R => ({ cells: Array(n).fill(null), styles: Array(n).fill('normal') });
  const put = (r: R, num: number | string, endIdx: number, st: CellStyle = 'normal') => {
    const s = String(num);
    for (let i = 0; i < s.length; i++) {
      const col = endIdx - (s.length - 1 - i);
      if (col >= 0) {
        r.cells[col] = s[i];
        r.styles[col] = st;
      }
    }
  };
  const activeBox = (r: R, endIdx: number, len: number) => {
    const typed = input.slice(-len);
    for (let i = 0; i < len; i++) {
      const col = endIdx - (len - 1 - i);
      if (col >= 0) {
        const ch = typed.length ? typed[typed.length - (len - i)] : undefined;
        r.cells[col] = ch ?? (i === len - 1 ? '؟' : '');
        r.styles[col] = hintLevel >= 2 ? 'glow' : 'active';
      }
    }
  };

  const q = blank();
  const dividend = blank();
  p.digits.forEach((d, i) => (dividend.cells[i] = String(d)));
  const work: R[] = [];

  // start-step hints
  if (pos?.s === 'start' && startHint >= 2) {
    // light the digits one after the other from the left; with a 2-digit divisor the
    // first two digits light up together (same color) because we take them together
    const k = twoDigit ? String(p.cycles[0].working).length : 1;
    p.digits.forEach((_, i) => {
      const group = i < k ? 0 : i - k + 1;
      if (sweep > group) dividend.styles[i] = `sweep${group}` as CellStyle;
    });
  }

  p.cycles.forEach((cy, k) => {
    if (pos && pos.c < k && !solved) return;
    // quotient digit
    if (solved || passed(pos, k, 'divide')) put(q, cy.digit, cy.endIdx, 'q');
    else if (pos && pos.c === k && pos.s === 'divide') activeBox(q, cy.endIdx, 1);

    const prod = blank();
    prod.sign = '−';
    if (solved || passed(pos, k, 'multiply')) put(prod, cy.product, cy.endIdx, 'prod');
    else if (pos && pos.c === k && pos.s === 'multiply') activeBox(prod, cy.endIdx, String(cy.product).length);
    else return;

    prod.line = true;
    const rem = blank();
    if (solved || passed(pos, k, 'subtract')) {
      put(rem, cy.remainder, cy.endIdx);
      if (cy.bringIdx !== null) {
        if (solved || passed(pos, k, 'bringDown')) put(rem, cy.bringDigit!, cy.bringIdx, 'used');
        else if (pos && pos.c === k && pos.s === 'bringDown') {
          if (hintLevel >= 1) {
            rem.cells[cy.bringIdx] = hintLevel >= 2 ? '؟' : '';
            rem.styles[cy.bringIdx] = hintLevel >= 2 ? 'glow' : 'arrowEnd';
            // dashed path from the digit down to its new place
            prod.cells[cy.bringIdx] = '';
            prod.styles[cy.bringIdx] = 'arrow';
            work.forEach((w) => {
              if (w.cells[cy.bringIdx!] === null) {
                w.cells[cy.bringIdx!] = '';
                w.styles[cy.bringIdx!] = 'arrow';
              }
            });
            dividend.styles[cy.bringIdx] = hintLevel >= 2 ? 'glow' : 'link';
            if (hintLevel >= 2) for (let i = 0; i < cy.bringIdx; i++) dividend.styles[i] = 'used';
          } else {
            rem.cells[cy.bringIdx] = '؟';
            rem.styles[cy.bringIdx] = 'active';
          }
        }
      }
    } else if (pos && pos.c === k && pos.s === 'subtract') {
      activeBox(rem, cy.endIdx, String(cy.remainder).length);
    }
    work.push(prod);
    if (rem.cells.some((c) => c !== null)) work.push(rem);
  });

  // multiply hint 1: light the quotient digit + the divisor
  const linkDivisor = !!pos && pos.s === 'multiply' && hintLevel >= 1;
  if (linkDivisor && pos) {
    const cyc = p.cycles[pos.c];
    q.styles[cyc.endIdx] = 'link';
  }
  // divide/subtract: light the working number
  if (pos && (pos.s === 'divide' || pos.s === 'subtract') && hintLevel >= 1) {
    const cyc = p.cycles[pos.c];
    const target = pos.c === 0 ? dividend : work[(pos.c - 1) * 2 + 1];
    const len = String(cyc.working).length;
    if (target) for (let i = 0; i < len; i++) if (target.styles[cyc.endIdx - i] !== undefined && target.cells[cyc.endIdx - i] !== null) target.styles[cyc.endIdx - i] = 'link';
  }

  const startArrow = pos?.s === 'start' && startHint >= 1;
  const arrowSpan = twoDigit ? String(p.cycles[0].working).length : n;

  const renderRow = (r: R, key: string, opts: { divisor?: boolean; bracket?: boolean } = {}) => (
    <View key={key} style={styles.ldRow}>
      <View style={[styles.ldLeft, { width: 70 }]}>
        {opts.divisor ? (
          <View style={[styles.ldDivisor, linkDivisor && styles.ldDivisorLink]}>
            <Text style={[styles.ldDivisorText, linkDivisor && { color: colors.ink }]}>{p.divisor}</Text>
          </View>
        ) : r.sign ? (
          <Text style={styles.ldSign}>{r.sign}</Text>
        ) : null}
      </View>
      <View style={[styles.ldCells, opts.bracket && styles.ldBracket, r.line && styles.ldLine]}>
        {r.cells.map((ch, i) => (
          <View key={i} style={[styles.ldCell, { width: cw }, cellStyle(r.styles[i])]}>
            {r.styles[i] === 'arrow' || r.styles[i] === 'arrowEnd' ? (
              <View style={styles.dropArrow}>
                <View style={styles.dropDash} />
                {r.styles[i] === 'arrowEnd' ? <ArrowHead dir="down" color={colors.sun} size={9} /> : <View style={styles.dropDash} />}
              </View>
            ) : (
              <Text style={[styles.ldText, textStyle(r.styles[i])]}>{ch ?? ''}</Text>
            )}
          </View>
        ))}
      </View>
    </View>
  );

  // × arrow from the quotient digit down to the divisor (first cycle)
  const link = pos?.s === 'multiply' && pos.c === 0 && hintLevel >= 1 ? 70 + p.cycles[0].endIdx * cw + cw / 2 : null;

  return (
    <View style={[styles.ld, link !== null && { paddingTop: LINK_H }]}>
      {startArrow ? (
        <View style={styles.ldRow}>
          <View style={{ width: 70 }} />
          <View style={[styles.readArrow, { width: cw * arrowSpan }]}>
            <View style={styles.readArrowLine} />
            <ArrowHead dir="right" color="#FF5A4F" size={11} />
          </View>
        </View>
      ) : null}
      {renderRow(q, 'q')}
      {renderRow(dividend, 'd', { divisor: true, bracket: true })}
      {work.map((r, i) => renderRow(r, `w${i}`))}
      {link !== null ? (
        <View style={styles.linkLayer} pointerEvents="none">
          <Svg width={link + 20} height={LINK_H + 60}>
            <BlockArrow
              d={`M ${link} ${LINK_H + 2} C ${link} 6 41 6 41 ${LINK_H + 18}`}
              tips={[{ x: 41, y: LINK_H + 36, dir: 'down' }]}
              badge={{ x: (link + 41) / 2, y: 20, text: '×' }}
            />
          </Svg>
        </View>
      ) : null}
    </View>
  );
}

function cellStyle(s: CellStyle | string) {
  if (s.startsWith('sweep')) {
    const g = Number(s.slice(5));
    return { backgroundColor: groupColors[g % groupColors.length], borderRadius: 8 };
  }
  switch (s) {
    case 'active':
      return { backgroundColor: colors.grapeSoft, borderWidth: 3, borderColor: colors.grape, borderRadius: 8 };
    case 'glow':
      return { backgroundColor: '#BBF7D0', borderWidth: 3, borderColor: colors.mintDeep, borderRadius: 8 };
    case 'link':
      return { backgroundColor: colors.sun, borderRadius: 8 };
    case 'used':
      return { backgroundColor: colors.seaSoft, borderRadius: 8 };
    default:
      return null;
  }
}

function textStyle(s: CellStyle | string) {
  if (s === 'q') return { color: '#4ADE80' };
  if (s === 'prod') return { color: colors.sun };
  if (s === 'normal') return null;
  if (s.startsWith('sweep')) return { color: colors.white };
  return { color: colors.ink }; // on a light highlight
}

/* ---------------- Hint visuals (rulers, arrows) ---------------- */

function HintPanel({ problem: p, pos, level, width }: { problem: DivisionProblem; pos: Pos; level: number; width: number }) {
  const cy = p.cycles[pos.c];
  const d = p.divisor;
  let body: ReactNode = null;

  switch (pos.s) {
    case 'divide': {
      const W = cy.working;
      const exact = d < 10 && cy.remainder === 0 && cy.digit > 1 && pos.c > 0;
      const paint = (i: number) => (level >= 2 ? (cy.digit === 1 ? colors.mint : groupColors[i % groupColors.length]) : '#FFFFFF');
      const segs = Array.from({ length: cy.digit }, (_, i) => ({ len: d, color: paint(i) }));
      // 25 ÷ 5 → five arrows of 5 side by side, then one arrow of 25 painted in fives
      body =
        exact && level === 1 ? (
          <Bars width={width} bars={[{ separate: true, segs: segs.map((s) => ({ ...s, color: '#4F9BD9', label: String(d) })) }]} />
        ) : (
          <Bars width={width} bars={[{ outline: W, segs: level >= 2 ? segs : undefined, tickEvery: d, unit: W <= 30 ? 1 : undefined, arrow: true, label: String(W) }]} />
        );
      break;
    }
    case 'multiply':
      // repeated addition: equal arrows with + between them, then one arrow painted group by group
      body =
        level === 1 || cy.digit === 1 || pos.c === 0 ? (
          <Bars width={width} bars={[{ separate: true, plus: true, segs: Array.from({ length: cy.digit }, () => ({ len: d, color: '#4F9BD9', label: String(d) })) }]} />
        ) : (
          <Bars width={width} bars={[{ arrow: true, tickEvery: d, segs: Array.from({ length: cy.digit }, (_, i) => ({ len: d, color: groupColors[i % groupColors.length] })) }]} />
        );
      break;
    case 'subtract': {
      const unit = cy.working <= 30 ? 1 : 10;
      const common = level >= 2 ? colors.mint : '#CFE8FB';
      body = (
        <Bars
          width={width}
          signs="−"
          bars={[
            {
              label: String(cy.working),
              arrow: true,
              unit,
              segs: [
                { len: cy.product, color: common },
                ...(cy.remainder > 0 ? [{ len: cy.remainder, color: level >= 2 ? colors.peach : common }] : []),
              ],
            },
            { label: String(cy.product), arrow: true, unit, segs: [{ len: cy.product, color: common }] },
          ]}
        />
      );
      break;
    }
    default:
      return null;
  }

  // pictures only (arrows / rulers / colors) – no sentences that give the answer away
  return (
    <View style={styles.hintCard}>
      <View style={{ alignItems: 'center' }}>{body}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  wideRow: { flexDirection: 'row', gap: 16, alignItems: 'flex-start' },
  ld: { paddingVertical: 2 },
  ldRow: { flexDirection: 'row', alignItems: 'center' },
  ldLeft: { alignItems: 'flex-end', paddingRight: 6 },
  ldCells: { flexDirection: 'row' },
  ldBracket: { borderLeftWidth: 4, borderTopWidth: 4, borderColor: colors.white, borderTopLeftRadius: 8, paddingLeft: 4 },
  ldLine: { borderBottomWidth: 3, borderBottomColor: colors.white },
  ldCell: { height: 32, alignItems: 'center', justifyContent: 'center', marginVertical: 1 },
  ldText: { fontFamily: fonts.black, fontSize: 23, color: colors.white, lineHeight: 32 },
  ldDivisor: { minWidth: 46, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  ldDivisorLink: { backgroundColor: colors.sun },
  ldDivisorText: { fontFamily: fonts.black, fontSize: 23, lineHeight: 32, color: colors.sun },
  ldSign: { fontFamily: fonts.black, fontSize: 24, lineHeight: 32, color: colors.coral },
  readArrow: { flexDirection: 'row', alignItems: 'center', marginLeft: 8, height: 22 },
  readArrowLine: { flex: 1, height: 5, backgroundColor: '#FF5A4F', borderRadius: 3 },
  linkLayer: { position: 'absolute', left: 0, top: 0 },
  dropArrow: { alignItems: 'center', justifyContent: 'center', height: '100%', gap: 3 },
  dropDash: { width: 4, height: 8, borderRadius: 2, backgroundColor: colors.sun },
  qCard: { paddingHorizontal: 12, paddingVertical: 5, gap: 10, alignItems: 'center', flexDirection: 'row-reverse' },
  qText: { flex: 1, fontFamily: fonts.black, fontSize: 18, lineHeight: 26, color: colors.ink, textAlign: 'right', writingDirection: 'rtl' },
  answerBox: {
    minWidth: 82,
    height: 50,
    borderRadius: radii.md,
    borderWidth: 3,
    borderColor: colors.grape,
    backgroundColor: colors.grapeSoft,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  answerText: { fontFamily: fonts.black, fontSize: 32, color: '#4A18C4', lineHeight: 46 },
  hintCard: { backgroundColor: '#FFFBE6', borderRadius: radii.lg, borderWidth: 4, borderColor: colors.sun, padding: 12, gap: 8 },
  fixed: { fontFamily: fonts.black, color: '#B9FFC4', fontSize: 23, lineHeight: 34, textAlign: 'center' },
});
