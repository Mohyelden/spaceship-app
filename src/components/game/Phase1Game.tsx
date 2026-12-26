import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import Svg, { Polygon, Rect } from 'react-native-svg';
import { feedbackFor } from '@/src/hints/hintEngine';
import { useStepHints } from '@/src/hints/useStepHints';
import {
  ROLE_LABELS,
  ROLE_ORDER,
  roleValue,
  type CardRole,
  type Phase1Problem,
} from '@/src/data/problems/prep';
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
import { DndProvider, Draggable, DropZone } from './DragDrop';

type Props = {
  problem: Phase1Problem;
  stat: StatKey;
  title: string;
  subtitle?: string;
  onBack: () => void;
  /** finished correctly */
  onSuccess: () => void;
  /** solution was shown after hints → repeat with a new problem */
  onRetry: () => void;
  successText?: string;
  successButton?: string;
  retryButton?: string;
};

/**
 * Preparatory level – phase 1: drag the NAME cards (المقسوم، المقسوم عليه،
 * ناتج القسمة، الباقي) next to their numbers around the rectangle.
 */
export function Phase1Game({
  problem,
  stat,
  title,
  subtitle,
  onBack,
  onSuccess,
  onRetry,
  successText = 'أحسنت! أتقنت المفاهيم 🎉',
  successButton = 'انتقل للمرحلة الثانية',
  retryButton = 'كرر المغامرة لتتخطى هذه المرحلة',
}: Props) {
  const { hints, mode, wrong, correct, help, helpOn } = useStepHints(stat);
  const { short, mid } = useRoom();
  const [deck] = useState(() => [...ROLE_ORDER].sort(() => Math.random() - 0.5));
  const [placed, setPlaced] = useState<Partial<Record<CardRole, boolean>>>({});
  const [failedRole, setFailedRole] = useState<CardRole | null>(null);
  const [msg, setMsg] = useState<{ text: string; tone: Tone }>({
    text: 'اسحب البطاقة وضعها في مكانها المناسب حول المستطيل 👇',
    tone: 'info',
  });
  const [solved, setSolved] = useState(false);
  const [dragging, setDragging] = useState(false);

  const done = ROLE_ORDER.every((r) => placed[r]);

  function onDrop(card: CardRole, zone: string) {
    if (solved || done) return;
    const target = zone as CardRole;
    if (placed[target]) {
      setMsg({ text: 'هذا المكان ممتلئ، اختر مكانًا فارغًا 🙂', tone: 'info' });
      return;
    }
    if (card === target) {
      correct();
      setFailedRole(null);
      const next = { ...placed, [card]: true };
      setPlaced(next);
      const finished = ROLE_ORDER.every((r) => next[r]);
      setMsg(
        finished
          ? { text: successText, tone: 'success' }
          : { text: `رائع! «${ROLE_LABELS[card]}» في مكانه الصحيح ✅`, tone: 'success' }
      );
      return;
    }
    setFailedRole(card);
    const h = wrong();
    if (h.solved) {
      setSolved(true);
      setPlaced({ dividend: true, divisor: true, quotient: true, remainder: true });
    }
    setMsg({ text: feedbackFor(h, mode), tone: h.solved ? 'error' : h.shown > 0 ? 'hint' : 'error' });
  }

  const showHint1 = hints.shown >= 1 && failedRole && !solved;
  // hint 2: two cards stay lit (one of them is right) and the rest are dimmed; the board itself is never coloured
  const glow = hints.shown >= 2 && !solved ? failedRole : null;
  const lit = glow ? new Set<CardRole>([glow, ...deck.filter((r) => r !== glow && !placed[r]).slice(0, 1)]) : null;

  return (
    <DndProvider<CardRole> onDrop={onDrop} onDragChange={setDragging}>
      <Screen
        scroll
        bg="engine"
        scrollEnabled={!dragging}
        header={
          <BattleHud
            title={title}
            onBack={onBack}
            foe={foeOf(stat)}
            hp={solved ? 1 : 1 - (ROLE_ORDER.filter((r) => placed[r]).length / ROLE_ORDER.length) * (stat === 'bank' ? 1 : 0.35)}
            intro={true}
            left={mode === 'on_demand' ? <HelpButton enabled={helpOn} onPress={() => setMsg({ text: feedbackFor(help(), mode), tone: 'hint' })} /> : null}
          />
        }
        footer={
          done || solved ? undefined : showHint1 && failedRole ? (
            // hint 1 lives at the bottom of the screen, not next to the rectangle (document rule)
            <View style={styles.hintCard}>
              <Text style={styles.hintTitle}>تلميح: أين توضع بطاقة «{ROLE_LABELS[failedRole]}»؟</Text>
              <ArrowHint role={failedRole} k={short ? 0.56 : 0.7} />
            </View>
          ) : (
            <Feedback message={msg.text} tone={msg.tone} compact={short} />
          )
        }
      >
        {/* short phones: the numbers are already on the board */}
        {short ? null : (
          <View style={styles.problem}>
            <Title3D text={`${problem.dividend} ÷ ${problem.divisor}`} size={34} />
          </View>
        )}

        <Panel light bodyStyle={[styles.boardCard, mid && { padding: 6 }]}>
          <Board problem={problem} placed={placed} short={short} mid={mid} />
        </Panel>

        {!done && !solved ? (
          <View style={[styles.tray, mid && { gap: 7, marginTop: 9 }]}>
            {deck.map((role) =>
              placed[role] ? null : (
                <Draggable key={role} item={role} disabled={!!lit && !lit.has(role)} style={styles.cardWrap}>
                  {({ selected, dragging: lifted }) => (
                    <Gloss
                      tone={lit?.has(role) ? 'mint' : selected ? 'sun' : 'grape'}
                      radius={20}
                      style={[lit && !lit.has(role) && styles.cardDim, lifted && styles.cardLifted]}
                      faceStyle={[styles.card, mid && { height: 48 }, short && styles.cardShort]}
                    >
                      <Text style={styles.cardText}>{ROLE_LABELS[role]}</Text>
                    </Gloss>
                  )}
                </Draggable>
              )
            )}
          </View>
        ) : null}

        {!done && !solved && !mid ? <Text style={styles.trayHint}>اسحب البطاقة، أو اضغطها ثم اضغط مكانها</Text> : null}

        {done || solved ? (
          <View style={styles.feedback}>
            <Feedback message={msg.text} tone={msg.tone} />
          </View>
        ) : null}

        {done && !solved ? <Button title={successButton} icon="🚀" variant="success" onPress={onSuccess} /> : null}
        {solved ? <Button title={retryButton} icon="🔁" onPress={onRetry} /> : null}
      </Screen>
    </DndProvider>
  );
}

/* ---------------- Board ---------------- */

function NumberPill({ value, short, mid }: { value: number; short?: boolean; mid?: boolean }) {
  return (
    <Gloss tone="sea" radius={14} depth={short ? 4 : 5} faceStyle={[styles.pill, mid && { height: 34 }, short && { height: 29 }]}>
      <Text style={[styles.pillText, mid && { fontSize: 22, lineHeight: 30 }, short && { fontSize: 20, lineHeight: 26 }]}>{value}</Text>
    </Gloss>
  );
}

function Slot({ role, filled, short, mid }: { role: CardRole; filled?: boolean; short?: boolean; mid?: boolean }) {
  return (
    <DropZone id={role} disabled={filled} style={styles.slotWrap}>
      {({ hovered, armed }) =>
        filled ? (
          <Gloss tone="mint" radius={14} depth={5} style={{ width: 104 }} faceStyle={{ height: short ? 27 : mid ? 32 : 41 }}>
            <Text style={styles.slotDone} numberOfLines={1}>
              {ROLE_LABELS[role]}
            </Text>
          </Gloss>
        ) : (
        <View
          style={[
            styles.slot,
            mid && { height: 37 },
            short && { height: 32 },
            armed && styles.slotArmed,
            hovered && styles.slotHover,
          ]}
        >
          <Text style={styles.slotText}>ضع هنا</Text>
        </View>
        )
      }
    </DropZone>
  );
}

function Board({
  problem,
  placed,
  short,
  mid,
}: {
  problem: Phase1Problem;
  placed: Partial<Record<CardRole, boolean>>;
  short?: boolean;
  mid?: boolean;
}) {
  return (
    <View style={styles.board}>
      {/* quotient: above the rectangle */}
      <View style={styles.rowTop}>
        <View style={styles.leftCol} />
        <View style={styles.topRight}>
          <View style={styles.stack}>
            <NumberPill short={short} mid={mid} value={roleValue(problem, 'quotient')} />
            <Slot short={short} mid={mid} role="quotient" filled={placed.quotient} />
          </View>
        </View>
      </View>

      <View style={styles.rowMid}>
        {/* divisor: outside, left */}
        <View style={[styles.leftCol, styles.stack]}>
          <NumberPill short={short} mid={mid} value={roleValue(problem, 'divisor')} />
          <Slot short={short} mid={mid} role="divisor" filled={placed.divisor} />
        </View>
        {/* the rectangle */}
        <View style={[styles.rect, mid && { minHeight: 124, padding: 6 }, short && { minHeight: 104, padding: 5 }]}>
          <View style={[styles.stack, { alignSelf: 'flex-start' }]}>
            <NumberPill short={short} mid={mid} value={roleValue(problem, 'dividend')} />
            <Slot short={short} mid={mid} role="dividend" filled={placed.dividend} />
          </View>
          <View style={{ alignSelf: 'flex-end' }}>
            <NumberPill short={short} mid={mid} value={roleValue(problem, 'remainder')} />
          </View>
        </View>
      </View>

      {/* remainder name: below the rectangle */}
      <View style={styles.rowBottom}>
        <View style={styles.leftCol} />
        <View style={styles.bottomRight}>
          <Slot short={short} mid={mid} role="remainder" filled={placed.remainder} />
        </View>
      </View>
    </View>
  );
}

/* ---------------- Hint 1: little rectangle + guiding arrow (bottom of screen) ---------------- */

function ArrowHint({ role, k }: { role: CardRole; k: number }) {
  const W = 200;
  const H = 120;
  const rect = { x: 60, y: 30, w: 100, h: 60 };
  const c = '#FFE600';
  let arrow: string;
  switch (role) {
    case 'divisor': // arrow pointing left, outside, top-left
      arrow = `${rect.x - 4},${rect.y + 4} ${rect.x - 30},${rect.y + 4} ${rect.x - 30},${rect.y - 6} ${rect.x - 50},${rect.y + 12} ${rect.x - 30},${rect.y + 30} ${rect.x - 30},${rect.y + 20} ${rect.x - 4},${rect.y + 20}`;
      break;
    case 'dividend': // arrow entering the rectangle
      arrow = `${rect.x - 50},${rect.y + 22} ${rect.x + 10},${rect.y + 22} ${rect.x + 10},${rect.y + 12} ${rect.x + 34},${rect.y + 30} ${rect.x + 10},${rect.y + 48} ${rect.x + 10},${rect.y + 38} ${rect.x - 50},${rect.y + 38}`;
      break;
    case 'quotient': // arrow up above the rectangle
      arrow = `${rect.x + 62},${rect.y - 2} ${rect.x + 62},${rect.y - 16} ${rect.x + 54},${rect.y - 16} ${rect.x + 70},${rect.y - 30} ${rect.x + 86},${rect.y - 16} ${rect.x + 78},${rect.y - 16} ${rect.x + 78},${rect.y - 2}`;
      break;
    default: // remainder: arrow down below the rectangle
      arrow = `${rect.x + 62},${rect.y + rect.h + 2} ${rect.x + 62},${rect.y + rect.h + 14} ${rect.x + 54},${rect.y + rect.h + 14} ${rect.x + 70},${rect.y + rect.h + 28} ${rect.x + 86},${rect.y + rect.h + 14} ${rect.x + 78},${rect.y + rect.h + 14} ${rect.x + 78},${rect.y + rect.h + 2}`;
  }
  return (
    <View style={{ alignItems: 'center' }}>
      <Svg width={W * k} height={H * k} viewBox={`0 0 ${W} ${H}`}>
        <Rect x={rect.x} y={rect.y} width={rect.w} height={rect.h} rx={4} fill="#5B9BD5" stroke="#2F5F8F" strokeWidth={3} />
        <Polygon points={arrow} fill={c} stroke={colors.ink} strokeWidth={1.5} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  problem: { alignItems: 'center', marginBottom: 6 },
  boardCard: { padding: 10 },
  board: { gap: 6 },
  rowTop: { flexDirection: 'row' },
  rowMid: { flexDirection: 'row', gap: 8 },
  rowBottom: { flexDirection: 'row' },
  leftCol: { width: 104 },
  topRight: { flex: 1, alignItems: 'flex-end' },
  bottomRight: { flex: 1, alignItems: 'flex-end' },
  stack: { alignItems: 'center', gap: 4 },
  rect: {
    flex: 1,
    minHeight: 150,
    borderRadius: radii.md,
    borderWidth: 4,
    borderColor: colors.seaDeep,
    backgroundColor: colors.seaSoft,
    padding: 10,
    justifyContent: 'space-between',
  },
  pill: { minWidth: 72, paddingHorizontal: 12, height: 42 },
  pillText: { fontFamily: fonts.black, color: colors.white, fontSize: 25, lineHeight: 36, textShadowColor: 'rgba(0,40,110,0.8)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 1 },
  slotWrap: {},
  slot: {
    width: 104,
    height: 46,
    borderRadius: radii.sm,
    borderWidth: 3,
    borderStyle: 'dashed',
    borderColor: colors.sunDeep,
    backgroundColor: colors.sunSoft,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  slotArmed: { borderColor: colors.grape, backgroundColor: colors.grapeSoft },
  slotHover: { borderStyle: 'solid', borderColor: colors.grapeDeep, backgroundColor: '#D9CCFF', transform: [{ scale: 1.06 }] },
  slotDone: { fontFamily: fonts.black, color: colors.white, fontSize: 17, lineHeight: 26 },
  slotText: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 24, color: colors.inkSoft },
  feedback: { marginTop: 12 },
  hintCard: {
    backgroundColor: colors.sunSoft,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.sun,
    paddingHorizontal: 12,
    paddingVertical: 2,
    flexDirection: 'row-reverse',
    alignItems: 'center',
  },
  hintTitle: { flex: 1, fontFamily: fonts.black, color: '#7A4B00', fontSize: 17, textAlign: 'center' },
  tray: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    marginTop: 14,
    zIndex: 10,
  },
  cardWrap: {},
  card: { minWidth: 140, height: 56, paddingHorizontal: 16 },
  cardShort: { minWidth: 128, height: 45, paddingHorizontal: 10 },
  cardDim: { opacity: 0.25 },
  cardLifted: { shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 12, shadowOffset: { width: 0, height: 8 } },
  cardText: { fontFamily: fonts.black, color: colors.white, fontSize: 21, lineHeight: 31, textShadowColor: 'rgba(20,0,80,0.75)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 1 },
  trayHint: { fontFamily: fonts.regular, color: '#DDE6FF', fontSize: 15, textAlign: 'center', marginTop: 8, marginBottom: 8 },
});
