import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import Svg from 'react-native-svg';
import { feedbackFor } from '@/src/hints/hintEngine';
import { useStepHints } from '@/src/hints/useStepHints';
import { PLACE_NAMES, type AreaProblem, type AreaSlot, type Col, type Row } from '@/src/data/problems/prep';
import { playSound } from '@/src/sound/sounds';
import { useFx } from '@/src/fx/fxStore';
import { useGameStore } from '@/src/store/gameStore';
import type { StatKey } from '@/src/storage/progress';
import { colors, radii } from '@/src/theme/colors';
import { fonts } from '@/src/theme/typography';
import { Button } from '../ui/Button';
import { Feedback, type Tone } from '../ui/Feedback';
import { Gloss, Panel } from '../ui/Gloss';
import { BattleHud } from '@/src/battle/BattleHud';
import { foeOf } from '@/src/battle/foes';
import { useRoom } from '@/src/components/ui/useRoom';
import { HelpButton } from '../ui/HelpButton';
import { Screen } from '../ui/Screen';
import { Title3D } from '../ui/Title3D';
import { BlockArrow } from './Bars';
import { DndProvider, Draggable, DropZone } from './DragDrop';

const key = (row: Row, col: Col) => `${row}-${col}`;

type Props = {
  problem: AreaProblem;
  stat: StatKey;
  title: string;
  subtitle?: string;
  /** ask "ناتج القسمة هو؟" (multiple choice) after the model is complete */
  withChoice: boolean;
  onBack: () => void;
  /** completed (and answered the multiple choice when asked) */
  onSuccess: () => void;
  /** solution was shown → a new problem must be solved */
  onRetry: () => void;
  successButton?: string;
};

/**
 * Preparatory level – phase 2: area model split into hundreds / tens / ones.
 * The child fills the glowing slot each time (quotient part → product → subtraction → carry).
 */
export function Phase2Game({ problem, stat, title, subtitle, withChoice, onBack, onSuccess, onRetry, successButton }: Props) {
  const { width } = useWindowDimensions();
  const wide = width >= 760;
  const { hints, mode, wrong, correct, help, helpOn } = useStepHints(stat);
  const reward = useGameStore((s) => s.reward);
  const [step, setStep] = useState(0);
  const { width: winW, short, mid } = useRoom();
  const [finalHit, setFinalHit] = useState(false);
  const [solved, setSolved] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [msg, setMsg] = useState<{ text: string; tone: Tone }>({
    text: 'اسحب الرقم المناسب إلى الخانة المضيئة ✨ (أو اضغط الرقم مباشرة)',
    tone: 'info',
  });
  const [choice, setChoice] = useState<{ wrong: number[]; done: boolean; failed?: boolean }>({ wrong: [], done: false });

  const slots = problem.slots;
  const finished = step >= slots.length;
  // main problem 55% → 25%, the reinforcement one (with the question) 25% → 0, free training 100% → 0
  const part = step / slots.length;
  const battleHp = solved ? (stat === 'bank' ? 1 : 0.55) : stat === 'bank' ? 1 - part : withChoice ? (finalHit ? 0 : 0.25 - part * 0.2) : 0.55 - part * 0.3;
  const active: AreaSlot | null = finished || solved ? null : slots[step];
  const filled = useMemo(() => {
    const m = new Map<string, number>();
    slots.forEach((s, i) => {
      if (i < step || solved) m.set(key(s.row, s.col), s.value);
    });
    m.set(key('partial', 0), problem.dividend);
    return m;
  }, [slots, step, solved, problem.dividend]);

  // Hint 2: narrow the choices to 3 numbers (the right one + 2 neighbours)
  const narrowed = useMemo(() => {
    if (!active || hints.shown < 2) return null;
    const others = problem.tiles
      .filter((t) => t !== active.value)
      .sort((a, b) => Math.abs(a - active.value) - Math.abs(b - active.value))
      .slice(0, 2);
    return new Set([active.value, ...others]);
  }, [active, hints.shown, problem.tiles]);

  function onDrop(tile: number, zone: string) {
    if (!active || solved) return;
    if (zone !== key(active.row, active.col)) {
      setMsg({ text: 'املأ الخانة المضيئة أولًا ✨', tone: 'info' });
      return;
    }
    if (tile === active.value) {
      correct();
      const next = step + 1;
      setStep(next);
      if (next >= slots.length) {
        setMsg({
          text: withChoice ? 'أحسنت! أكملت النموذج. أجب عن السؤال الأخير 👇' : 'رائع! أكملت نموذج المستطيل بنجاح 🎉',
          tone: 'success',
        });
      } else {
        setMsg({ text: praise(next, slots[next].row), tone: 'success' });
      }
      return;
    }
    const h = wrong();
    if (h.solved) {
      setSolved(true);
      setMsg({ text: 'إليك الحل كاملًا 👀 ادرسه جيدًا، ثم كرر المغامرة بمسألة جديدة لتأكيد فهمك', tone: 'error' });
      return;
    }
    setMsg({ text: feedbackFor(h, mode), tone: h.shown > 0 ? 'hint' : 'error' });
  }

  const hint1 = active && hints.shown >= 1 ? active : null;
  const glowSlot = active && hints.shown >= 2 ? key(active.row, active.col) : null;
  const linkCells = hint1 ? linkedCells(hint1) : [];

  const board = (
    <Panel light bodyStyle={styles.boardCard}>
      <AreaBoard
        problem={problem}
        filled={filled}
        active={active}
        glowSlot={glowSlot}
        linkCells={linkCells}
        hintRow={hint1?.row ?? null}
        hintCol={hint1?.col ?? null}
        divisorGlow={hint1?.row === 'product'}
        sumHint={choice.wrong.length >= 1 && !choice.done}
      />
    </Panel>
  );

  const palette =
    !finished && !solved ? (
      <Panel style={wide ? undefined : { marginTop: short ? 5 : 10 }} bodyStyle={[styles.palette, mid && { paddingBottom: 6 }]}>
        {mid ? <View style={{ height: 6 }} /> : <Text style={styles.paletteTitle}>لوحة الأرقام</Text>}
        <View style={styles.tiles}>
          {problem.tiles.map((t) => {
            const dim = narrowed ? !narrowed.has(t) : false;
            const lit = narrowed ? narrowed.has(t) : false;
            return (
              <Draggable key={t} item={t} disabled={dim} style={styles.tileWrap}>
                {({ dragging: lifted }) => (
                  <Gloss tone={lit ? 'mint' : 'sun'} radius={16} depth={5} style={[dim && styles.tileDim, lifted && styles.tileLifted]} faceStyle={[styles.tile, winW < 380 && { width: 66 }, winW < 350 && { width: 58 }, mid && { height: 42 }, short && { height: 38 }]}>
                    <Text style={styles.tileText}>{t}</Text>
                  </Gloss>
                )}
              </Draggable>
            );
          })}
        </View>
      </Panel>
    ) : null;

  return (
    <DndProvider<number> onDrop={onDrop} onDragChange={setDragging} autoTarget={active ? key(active.row, active.col) : null}>
      <Screen
        scroll
        bg="engine"
        scrollEnabled={!dragging}
        maxWidth={wide ? 980 : 560}
        header={
          <BattleHud
            title={title}
            onBack={onBack}
            foe={foeOf(stat)}
            hp={battleHp}
            intro={stat === 'bank'}
            left={mode === 'on_demand' ? <HelpButton enabled={helpOn} onPress={() => setMsg({ text: feedbackFor(help(), mode), tone: 'hint' })} /> : null}
          />
        }
        footer={finished || solved ? undefined : <Feedback message={msg.text} tone={msg.tone} compact={short} />}
      >
        {mid ? null : (
          <View style={styles.problem}>
            <Title3D text={`${problem.dividend} ÷ ${problem.divisor}`} size={34} />
          </View>
        )}

        {wide ? (
          <View style={styles.wideRow}>
            <View style={{ flex: 1.4 }}>{board}</View>
            <View style={{ flex: 1 }}>{palette}</View>
          </View>
        ) : (
          <>
            {board}
            {palette}
          </>
        )}

        {finished || solved ? (
          <View style={{ marginTop: 12 }}>
            <Feedback message={msg.text} tone={msg.tone} />
          </View>
        ) : null}

        {solved ? <Button title="كرر المغامرة بمسألة جديدة" icon="🔁" onPress={onRetry} style={{ marginTop: 14 }} /> : null}

        {finished && !solved && !withChoice ? (
          <Button title={successButton ?? 'تابع'} icon="🚀" variant="success" onPress={onSuccess} style={{ marginTop: 14 }} />
        ) : null}

        {finished && !solved && withChoice ? (
          <ChoiceQuestion
            problem={problem}
            state={choice}
            onPick={(v) => {
              if (choice.done) return;
              if (v === problem.mc.answer) {
                setFinalHit(true);
                reward(useFx.getState().correct());
                playSound('correct');
                setChoice({ ...choice, done: true });
                setMsg({ text: `أحسنت! ناتج القسمة هو ${problem.quotient} 🌟`, tone: 'success' });
              } else {
                playSound('hint');
                useFx.getState().wrong();
                const w = [...choice.wrong, v];
                if (w.length >= 3) {
                  setChoice({ wrong: w, done: true, failed: true });
                  setMsg({ text: `ناتج القسمة هو ${problem.parts.join(' + ')} = ${problem.quotient}. كرر المغامرة بمسألة جديدة 💪`, tone: 'error' });
                  return;
                }
                setChoice({ ...choice, wrong: w });
                setMsg({
                  text: w.length === 1 ? 'اجمع أجزاء ناتج القسمة: اتبع السهم الأحمر فوق المستطيل ➕' : 'اختر من بين الرقمين المضيئين 👇',
                  tone: 'hint',
                });
              }
            }}
            onDone={choice.failed ? onRetry : onSuccess}
            successButton={choice.failed ? 'كرر المغامرة بمسألة جديدة' : successButton}
          />
        ) : null}
      </Screen>
    </DndProvider>
  );
}

const ROW_PROMPT: Record<Row, string> = {
  top: 'اختر الرقم المناسب للخانة المضيئة',
  partial: 'اختر الرقم المناسب لهذه الخانة',
  product: 'اضرب المقسوم عليه في الناتج الجزئي',
  rest: 'اطرح لتعرف المتبقي',
};

function praise(i: number, row: Row) {
  const list = ['أحسنت! ✅', 'رائع يا بطل! ⭐', 'ممتاز! استمر 🚀', 'إجابة صحيحة 👏'];
  return `${list[i % list.length]} ${ROW_PROMPT[row]}`;
}

/** Cells to light for hint 1 of each row type */
function linkedCells(s: AreaSlot): string[] {
  if (s.row === 'partial') return [key('rest', (s.col - 1) as Col)];
  if (s.row === 'product') return [key('top', s.col)];
  if (s.row === 'rest') return [key('partial', s.col), key('product', s.col)];
  return [];
}

/* ---------------- Board ---------------- */

function AreaBoard({
  problem,
  filled,
  active,
  glowSlot,
  linkCells,
  hintRow,
  hintCol,
  divisorGlow,
  sumHint,
}: {
  problem: AreaProblem;
  filled: Map<string, number>;
  active: AreaSlot | null;
  glowSlot: string | null;
  linkCells: string[];
  hintRow: Row | null;
  hintCol: Col | null;
  divisorGlow: boolean;
  /** multiple-choice hint: arrow over the quotient parts with + signs between them */
  sumHint?: boolean;
}) {
  const [w, setW] = useState(0);
  const cols: Col[] = [0, 1, 2];
  const rows: Row[] = ['partial', 'product', 'rest'];
  return (
    <View style={styles.board} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <View style={styles.boardRow}>
        <View style={styles.divCol} />
        {cols.map((c) => (
          <View key={c} style={styles.colHead}>
            <Text style={styles.placeName}>{PLACE_NAMES[c]}</Text>
          </View>
        ))}
      </View>
      {sumHint ? (
        <View style={styles.boardRow}>
          <View style={styles.divCol} />
          <View style={styles.sumArrow}>
            <View style={styles.sumArrowLine} />
            <View style={styles.sumArrowHead} />
          </View>
        </View>
      ) : null}
      <View style={styles.boardRow}>
        <View style={styles.divCol} />
        <View style={styles.topCells}>
          {cols.map((c) => (
            <Cell key={c} id={key('top', c)} value={filled.get(key('top', c))} active={active} glowSlot={glowSlot} link={linkCells} hinted={hintRow !== null} top />
          ))}
          {sumHint
            ? ['33.33%', '66.66%'].map((left) => (
                <View key={left} style={[styles.plus, { left }]} pointerEvents="none">
                  <Text style={styles.plusText}>+</Text>
                </View>
              ))
            : null}
        </View>
      </View>
      <View style={styles.boardRow}>
        <View style={styles.divCol}>
          <View style={[styles.divisor, divisorGlow && styles.divisorGlow]}>
            <Text style={styles.divisorText}>{problem.divisor}</Text>
          </View>
        </View>
        <View style={styles.rect}>
          {rows.map((r, ri) => (
            <View key={r} style={[styles.rectRow, ri < 2 && styles.rectRowLine]}>
              {cols.map((c) => (
                <View key={c} style={[styles.rectCell, c < 2 && styles.rectCellLine]}>
                  {r === 'product' ? <Text style={styles.sign}>−</Text> : null}
                  <Cell
                    id={key(r, c)}
                    value={filled.get(key(r, c))}
                    active={active}
                    glowSlot={glowSlot}
                    link={linkCells}
                    fixed={r === 'partial' && c === 0}
                    hinted={hintRow !== null}
                  />
                </View>
              ))}
            </View>
          ))}
        </View>
      </View>
      {w > 0 && hintRow !== null && hintCol !== null ? <HintArrow w={w} row={hintRow} col={hintCol} /> : null}
    </View>
  );
}

/* Fixed board geometry shared by the layout and the arrows drawn over it */
const HEAD_H = 46;
const TOP_H = 44;
const GAP = 4;
const DIV_W = 46;
const RECT_Y = HEAD_H + GAP + TOP_H + GAP;
const ROW_H = 53.5;

/** Hint 1 of each row, drawn over the model exactly like the figures in the document */
function HintArrow({ w, row, col }: { w: number; row: Row; col: Col }) {
  const x0 = DIV_W + GAP;
  const cw = (w - x0) / 3;
  const left = x0 + cw * col;
  const mid = left + cw / 2;
  const rowY = (r: number) => RECT_Y + 3 + 26 + r * ROW_H;
  const topY = HEAD_H + GAP + TOP_H / 2;
  const h = RECT_Y + 6 + 3 * ROW_H;
  let arrow;
  if (row === 'top') {
    // bent yellow arrow: rises beside the slot and points at مئات / عشرات / آحاد
    const x = Math.max(left - 1, 8);
    arrow = <BlockArrow color="#FFE600" d={`M ${x} ${topY + 20} L ${x} 44 Q ${x} 32 ${x + 10} 32 L ${Math.max(x + 10, mid - 32)} 32`} tips={[{ x: mid - 20, y: 32, dir: 'right' }]} />;
  } else if (row === 'partial') {
    // from the remainder of the previous column up into this cell: same number (=)
    const x = left - 13;
    arrow = (
      <BlockArrow
        d={`M ${x} ${rowY(2) + 16} L ${x} ${rowY(0) + 12} Q ${x} ${rowY(0)} ${x + 12} ${rowY(0)} L ${left + 8} ${rowY(0)}`}
        tips={[{ x: left + 21, y: rowY(0), dir: 'right' }]}
        badge={{ x, y: rowY(1), text: '=' }}
      />
    );
  } else if (row === 'product') {
    // from the divisor to the partial quotient of this column, with ×
    arrow =
      col === 0 ? (
        <BlockArrow
          d={`M 23 ${RECT_Y + 2} L 23 ${topY + 12} Q 23 ${topY} 34 ${topY} L ${x0} ${topY}`}
          tips={[{ x: x0 + 13, y: topY, dir: 'right' }]}
          badge={{ x: 20, y: topY - 18, text: '×' }}
        />
      ) : (
        <BlockArrow
          d={`M 23 ${RECT_Y + 2} L 23 22 Q 23 10 35 10 L ${left + 1} 10 Q ${left + 13} 10 ${left + 13} 22 L ${left + 13} ${HEAD_H - 6}`}
          tips={[{ x: left + 13, y: HEAD_H + GAP + 5, dir: 'down' }]}
          badge={{ x: 23, y: topY - 6, text: '×' }}
        />
      );
  } else {
    // links the number and the one under it, with −
    const x = left + cw - 5;
    arrow = (
      <BlockArrow
        d={`M ${x - 6} ${rowY(0)} L ${x} ${rowY(0)} L ${x} ${rowY(1)} L ${x - 6} ${rowY(1)}`}
        tips={[
          { x: x - 16, y: rowY(0), dir: 'left' },
          { x: x - 16, y: rowY(1), dir: 'left' },
        ]}
        badge={{ x, y: (rowY(0) + rowY(1)) / 2, text: '−' }}
      />
    );
  }
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width={w} height={h}>
        {arrow}
      </Svg>
    </View>
  );
}

function Cell({
  id,
  value,
  active,
  glowSlot,
  link,
  top,
  fixed,
  hinted,
}: {
  id: string;
  value?: number;
  active: AreaSlot | null;
  glowSlot: string | null;
  link: string[];
  top?: boolean;
  fixed?: boolean;
  /** hint 1 is on screen: the wanted slot turns yellow */
  hinted?: boolean;
}) {
  const isActive = active && key(active.row, active.col) === id;
  const isLinked = link.includes(id);
  if (value !== undefined) {
    return (
      <View style={[styles.cell, top ? styles.cellTopFilled : styles.cellFilled, fixed && styles.cellFixed, isLinked && styles.cellLinked]}>
        <Text style={[styles.cellText, top && { color: colors.white }]} numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </Text>
      </View>
    );
  }
  return (
    <DropZone id={id} disabled={!isActive} style={styles.cellZone}>
      {({ hovered }) => (
        <View
          style={[
            styles.cell,
            styles.cellEmpty,
            isActive && styles.cellActive,
            isActive && hinted && styles.cellHinted,
            isActive && hovered && styles.cellHover,
            glowSlot === id && styles.cellGlow,
          ]}
        >
          <Text style={[styles.cellText, { color: isActive ? colors.grapeDeep : colors.paperLine }]}>{isActive ? '؟' : '…'}</Text>
        </View>
      )}
    </DropZone>
  );
}

/* ---------------- Multiple choice: "ناتج القسمة هو" ---------------- */

function ChoiceQuestion({
  problem,
  state,
  onPick,
  onDone,
  successButton,
}: {
  problem: AreaProblem;
  state: { wrong: number[]; done: boolean };
  onPick: (v: number) => void;
  onDone: () => void;
  successButton?: string;
}) {
  // 1st mistake: show the addition of the quotient parts.
  // 2nd mistake: narrow the choice to 2 lit options (the answer + one other).
  const other = problem.mc.options.find((o) => o !== problem.mc.answer && o !== state.wrong[state.wrong.length - 1]);
  const litSet = state.wrong.length >= 2 ? new Set([problem.mc.answer, other ?? -1]) : null;
  const last = state.wrong[state.wrong.length - 1];
  return (
    <Panel light style={{ marginTop: 12 }} bodyStyle={styles.mcCard}>
      <Text style={styles.mcTitle}>ناتج القسمة هو:</Text>
      {state.wrong.length >= 1 && !state.done ? (
        <View style={styles.sumRow}>
          <Text style={styles.sumText}>{problem.parts.join('  +  ')}  =  ؟</Text>
        </View>
      ) : null}
      <View style={styles.mcRow}>
        {problem.mc.options.map((o) => {
          const isWrong = !state.done && o === last;
          const isRight = state.done && o === problem.mc.answer;
          const dimmed = !state.done && !!litSet && !litSet.has(o);
          const lit = !state.done && !!litSet && litSet.has(o) && !isWrong;
          return (
            <Pressable
              key={o}
              onPress={() => onPick(o)}
              disabled={state.done || dimmed}
              style={[styles.mcOpt, isWrong && styles.mcWrong, isRight && styles.mcRight, lit && styles.mcLit, dimmed && { opacity: 0.2 }]}
              accessibilityRole="button"
            >
              <Text style={[styles.mcText, (isRight || isWrong) && { color: colors.white }]}>{o}</Text>
            </Pressable>
          );
        })}
      </View>
      {state.done ? <Button title={successButton ?? 'تابع'} icon="🚀" variant="success" onPress={onDone} /> : null}
    </Panel>
  );
}

const styles = StyleSheet.create({
  problem: { alignItems: 'center', marginBottom: 6 },
  wideRow: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  boardCard: { padding: 7 },
  board: { gap: 4 },
  boardRow: { flexDirection: 'row', alignItems: 'stretch', gap: 4 },
  divCol: { width: 46, alignItems: 'center', justifyContent: 'flex-start' },
  colHead: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: 46 },
  placeName: { fontFamily: fonts.black, fontSize: 17, color: colors.inkSoft },
  topCells: { flex: 1, flexDirection: 'row', gap: 4 },
  plus: {
    position: 'absolute',
    top: 9,
    width: 26,
    height: 26,
    marginLeft: -13,
    borderRadius: 13,
    backgroundColor: colors.coral,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.white,
    zIndex: 5,
  },
  plusText: { fontFamily: fonts.black, color: colors.white, fontSize: 18, lineHeight: 22 },
  sumArrow: { flex: 1, flexDirection: 'row', alignItems: 'center', height: 20, paddingHorizontal: 6 },
  sumArrowLine: { flex: 1, height: 6, backgroundColor: colors.coral, borderRadius: 3 },
  sumArrowHead: {
    width: 0,
    height: 0,
    borderTopWidth: 10,
    borderBottomWidth: 10,
    borderLeftWidth: 16,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    borderLeftColor: colors.coral,
    marginLeft: -2,
  },
  divisor: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#1696F0',
    borderWidth: 2,
    borderColor: '#BDEBFF',
    borderBottomWidth: 5,
    borderBottomColor: '#0750A6',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  divisorGlow: { backgroundColor: colors.grape, transform: [{ scale: 1.1 }] },
  divisorText: { fontFamily: fonts.black, color: colors.white, fontSize: 22 },
  rect: { flex: 1, borderWidth: 3, borderColor: colors.seaDeep, borderRadius: 12, backgroundColor: colors.seaSoft, overflow: 'hidden' },
  rectRow: { flexDirection: 'row' },
  rectRowLine: { borderBottomWidth: 1.5, borderBottomColor: '#9CD8F5' },
  rectCell: { flex: 1, padding: 4, flexDirection: 'row', alignItems: 'center' },
  rectCellLine: { borderRightWidth: 1.5, borderRightColor: '#9CD8F5' },
  sign: { fontFamily: fonts.black, color: colors.coral, fontSize: 16, width: 10 },
  cellZone: { flex: 1 },
  cell: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  cellEmpty: { borderWidth: 2, borderStyle: 'dashed', borderColor: '#B7C6E8', backgroundColor: 'rgba(255,255,255,0.6)' },
  cellActive: { borderStyle: 'solid', borderColor: colors.grape, backgroundColor: colors.grapeSoft, borderWidth: 3 },
  cellHinted: { borderColor: colors.sunDeep, backgroundColor: '#FFF27A' },
  cellHover: { backgroundColor: '#D9CCFF', transform: [{ scale: 1.05 }] },
  cellGlow: { borderColor: colors.mintDeep, backgroundColor: '#BBF7D0' },
  cellFilled: { backgroundColor: colors.white, borderWidth: 2, borderColor: '#C7E9FB', borderBottomWidth: 5, borderBottomColor: '#8CC9EE' },
  cellTopFilled: { backgroundColor: '#FF9331', borderWidth: 2, borderColor: '#FFD9A8', borderBottomWidth: 5, borderBottomColor: '#B84A00' },
  cellFixed: { backgroundColor: colors.white, borderColor: colors.seaDeep },
  cellLinked: { backgroundColor: colors.sun, borderColor: colors.sunDeep, borderWidth: 3 },
  cellText: { fontFamily: fonts.black, fontSize: 21, lineHeight: 31, color: colors.ink },
  palette: { paddingHorizontal: 8, paddingBottom: 10, paddingTop: 2 },
  paletteTitle: { fontFamily: fonts.black, color: colors.white, fontSize: 17, lineHeight: 27, textAlign: 'center', marginBottom: 3 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  tileWrap: {},
  tile: { width: 72, height: 50 },
  tileDim: { opacity: 0.18 },
  tileLifted: { shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 6 } },
  tileText: { fontFamily: fonts.black, fontSize: 24, lineHeight: 35, color: '#4A2300' },
  mcCard: { padding: 14, gap: 10 },
  mcTitle: { fontFamily: fonts.black, color: colors.ink, fontSize: 20, textAlign: 'center' },
  sumRow: { backgroundColor: colors.sunSoft, borderRadius: radii.md, padding: 8, borderWidth: 2, borderColor: colors.sun },
  sumText: { fontFamily: fonts.black, color: colors.ink, fontSize: 20, textAlign: 'center' },
  mcRow: { flexDirection: 'row', gap: 10, justifyContent: 'center' },
  mcOpt: {
    flex: 1,
    maxWidth: 120,
    height: 60,
    borderRadius: radii.md,
    backgroundColor: colors.paperSoft,
    borderWidth: 3,
    borderColor: colors.paperLine,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mcWrong: { backgroundColor: colors.coral, borderColor: colors.coral, opacity: 0.6 },
  mcRight: { backgroundColor: colors.mint, borderColor: colors.mintDeep },
  mcLit: { borderColor: colors.mint, backgroundColor: '#BBF7D0' },
  mcText: { fontFamily: fonts.black, fontSize: 24, color: colors.ink },
});
