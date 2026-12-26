import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { G, Line, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { colors } from '@/src/theme/colors';

/**
 * Number-line "rulers" and arrows used by the hints in the document
 * (ruler of length 6 with arrow head, 12 split into fives, 78 split into 23s ...)
 */
export type Seg = { len: number; color: string; label?: string };

export type BarSpec = {
  /** total length drawn as an outlined ruler (uncolored part stays white) */
  outline?: number;
  /** colored segments drawn from 0, one after the other */
  segs?: Seg[];
  /** draw segments as separate arrows with a small gap (repeated addition) */
  separate?: boolean;
  /** tick every N units */
  tickEvery?: number;
  /** fine ruler graduation every N units */
  unit?: number;
  /** sign drawn between separate arrows (repeated addition) */
  plus?: boolean;
  /** text shown at the start of the bar */
  label?: string;
  arrow?: boolean;
};

const ROW_H = 46;
const LABEL_W = 44;

export function Bars({
  bars,
  width,
  scaleMax,
  signs,
}: {
  bars: BarSpec[];
  width: number;
  scaleMax?: number;
  /** sign drawn between consecutive bars (e.g. "−") */
  signs?: string;
}) {
  // gap between separate arrows, in units (about 26 px)
  const segSum = Math.max(1, ...bars.map((b) => (b.segs ?? []).reduce((a, s) => a + s.len, 0)));
  const gapU = (segSum * 26) / Math.max(120, width - LABEL_W - 18 - 26 * 5);
  const max =
    scaleMax ??
    Math.max(
      ...bars.map((b) =>
        Math.max(b.outline ?? 0, (b.segs ?? []).reduce((a, s) => a + s.len, 0) + (b.separate ? ((b.segs?.length ?? 1) - 1) * gapU : 0))
      ),
      1
    );
  const usable = width - LABEL_W - 18;
  const k = usable / max;
  const height = bars.length * ROW_H + (signs ? (bars.length - 1) * 4 : 0) + 6;

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height}>
        {bars.map((b, row) => {
          const y = 6 + row * ROW_H;
          const barY = y + 6;
          const bh = 18;
          const elems: ReactNode[] = [];
          const x0 = LABEL_W;

          if (b.label) {
            elems.push(
              <SvgText fontFamily="BalooBhaijaan2_800ExtraBold" key="lbl" x={LABEL_W - 8} y={barY + 15} fontSize={16} fontWeight="bold" fill={colors.ink} textAnchor="end">
                {b.label}
              </SvgText>
            );
          }

          if (b.outline) {
            elems.push(
              <Rect key="out" x={x0} y={barY} width={b.outline * k} height={bh} rx={4} fill="#FFFFFF" stroke={colors.ink} strokeWidth={2} />
            );
          }

          let x = x0;
          (b.segs ?? []).forEach((s, i) => {
            const w = s.len * k;
            const gap = b.separate && i > 0 ? gapU * k : 0;
            x += gap;
            elems.push(
              <Rect key={`s${i}`} x={x} y={barY} width={Math.max(w - (b.separate ? 2 : 0), 2)} height={bh} rx={4} fill={s.color} stroke={colors.ink} strokeWidth={1.5} />
            );
            if (b.separate) {
              elems.push(
                <Polygon key={`h${i}`} points={`${x + w - 2},${barY - 3} ${x + w + 8},${barY + bh / 2} ${x + w - 2},${barY + bh + 3}`} fill={s.color} stroke={colors.ink} strokeWidth={1.5} />
              );
            }
            if (b.plus && i > 0) {
              elems.push(
                <SvgText fontFamily="BalooBhaijaan2_800ExtraBold" key={`p${i}`} x={x - gap / 2 + 4} y={barY + 16} fontSize={18} fontWeight="bold" fill={colors.coral} textAnchor="middle">
                  +
                </SvgText>
              );
            }
            if (s.label) {
              elems.push(
                <SvgText fontFamily="BalooBhaijaan2_800ExtraBold" key={`l${i}`} x={x + w / 2} y={barY + bh + 16} fontSize={13} fontWeight="bold" fill={colors.ink} textAnchor="middle">
                  {s.label}
                </SvgText>
              );
            }
            x += w;
          });

          if (b.unit) {
            const end = b.outline ?? (b.segs ?? []).reduce((a, s) => a + s.len, 0);
            for (let u = b.unit; u < end; u += b.unit) {
              elems.push(<Line key={`u${u}`} x1={x0 + u * k} x2={x0 + u * k} y1={barY + bh - 8} y2={barY + bh} stroke={colors.ink} strokeWidth={1.2} />);
            }
          }

          const total = b.outline ?? (b.segs ?? []).reduce((a, s) => a + s.len, 0);
          if (b.tickEvery && total > 0) {
            for (let t = b.tickEvery; t < total; t += b.tickEvery) {
              elems.push(<Line key={`t${t}`} x1={x0 + t * k} x2={x0 + t * k} y1={barY - 4} y2={barY + bh + 4} stroke={colors.ink} strokeWidth={2} />);
              elems.push(
                <SvgText fontFamily="BalooBhaijaan2_800ExtraBold" key={`tl${t}`} x={x0 + t * k} y={barY + bh + 16} fontSize={11} fill={colors.inkSoft} textAnchor="middle">
                  {t}
                </SvgText>
              );
            }
          }

          if (b.arrow && !b.separate) {
            const ex = x0 + total * k;
            elems.push(
              <Polygon key="arrow" points={`${ex},${barY - 5} ${ex + 12},${barY + bh / 2} ${ex},${barY + bh + 5}`} fill={colors.ink} />
            );
          }

          return <G key={row}>{elems}</G>;
        })}
        {signs && bars.length > 1 ? (
          <SvgText fontFamily="BalooBhaijaan2_800ExtraBold" x={14} y={ROW_H + 10} fontSize={26} fontWeight="bold" fill={colors.coral} textAnchor="middle">
            {signs}
          </SvgText>
        ) : null}
      </Svg>
    </View>
  );
}

/** Curved arrow "a ⤻ b" with an operator on top — used for × hints */
export function CurvedLink({
  from,
  to,
  op,
  width = 220,
  color = colors.grape,
}: {
  from: string;
  to: string;
  op: string;
  width?: number;
  color?: string;
}) {
  const h = 92;
  return (
    <View style={{ width, height: h }}>
      <Svg width={width} height={h}>
        <Rect x={6} y={46} width={58} height={40} rx={10} fill={colors.sunSoft} stroke={colors.sun} strokeWidth={2} />
        <SvgText fontFamily="BalooBhaijaan2_800ExtraBold" x={35} y={74} fontSize={22} fontWeight="bold" fill={colors.ink} textAnchor="middle">
          {from}
        </SvgText>
        <Rect x={width - 64} y={46} width={58} height={40} rx={10} fill={colors.seaSoft} stroke={colors.sea} strokeWidth={2} />
        <SvgText fontFamily="BalooBhaijaan2_800ExtraBold" x={width - 35} y={74} fontSize={22} fontWeight="bold" fill={colors.ink} textAnchor="middle">
          {to}
        </SvgText>
        <Path d={`M35 44 Q${width / 2} -10 ${width - 35} 32`} stroke={color} strokeWidth={4} fill="none" strokeLinecap="round" />
        <Polygon points={`${width - 44},28 ${width - 26},28 ${width - 35},44`} fill={color} />
        <Rect x={width / 2 - 18} y={6} width={36} height={30} rx={15} fill={color} />
        <SvgText fontFamily="BalooBhaijaan2_800ExtraBold" x={width / 2} y={28} fontSize={20} fontWeight="bold" fill="#FFFFFF" textAnchor="middle">
          {op}
        </SvgText>
      </Svg>
    </View>
  );
}

/** Solid triangle arrow head drawn with views (crisp on every phone, unlike text glyphs) */
export function ArrowHead({ dir = 'right', color = colors.ink, size = 10 }: { dir?: 'right' | 'down' | 'left' | 'up'; color?: string; size?: number }) {
  const t = 'transparent';
  const base = { width: 0, height: 0 } as const;
  if (dir === 'right' || dir === 'left')
    return (
      <View
        style={{
          ...base,
          borderTopWidth: size,
          borderBottomWidth: size,
          borderTopColor: t,
          borderBottomColor: t,
          [dir === 'right' ? 'borderLeftWidth' : 'borderRightWidth']: size * 1.5,
          [dir === 'right' ? 'borderLeftColor' : 'borderRightColor']: color,
        }}
      />
    );
  return (
    <View
      style={{
        ...base,
        borderLeftWidth: size,
        borderRightWidth: size,
        borderLeftColor: t,
        borderRightColor: t,
        [dir === 'down' ? 'borderTopWidth' : 'borderBottomWidth']: size * 1.5,
        [dir === 'down' ? 'borderTopColor' : 'borderBottomColor']: color,
      }}
    />
  );
}

export type ArrowTip = { x: number; y: number; dir: 'right' | 'left' | 'up' | 'down' };

/**
 * Thick outlined block arrow like the ones drawn in the document. Must be rendered inside an <Svg>.
 * `d` is the shaft; every tip draws a solid head whose point is exactly at (x, y).
 */
export function BlockArrow({
  d,
  tips,
  color = '#4F9BD9',
  badge,
}: {
  d: string;
  tips: ArrowTip[];
  color?: string;
  /** operator shown on the arrow (× − =) */
  badge?: { x: number; y: number; text: string };
}) {
  const L = 14;
  const H = 10;
  const pts = ({ x, y, dir }: ArrowTip) =>
    dir === 'right'
      ? `${x},${y} ${x - L},${y - H} ${x - L},${y + H}`
      : dir === 'left'
        ? `${x},${y} ${x + L},${y - H} ${x + L},${y + H}`
        : dir === 'up'
          ? `${x},${y} ${x - H},${y + L} ${x + H},${y + L}`
          : `${x},${y} ${x - H},${y - L} ${x + H},${y - L}`;
  return (
    <G>
      <Path d={d} stroke={colors.ink} strokeWidth={10} fill="none" strokeLinejoin="round" />
      {tips.map((t, i) => (
        <Polygon key={`o${i}`} points={pts(t)} fill={color} stroke={colors.ink} strokeWidth={3} strokeLinejoin="round" />
      ))}
      <Path d={d} stroke={color} strokeWidth={7} fill="none" strokeLinejoin="round" />
      {badge ? (
        <G>
          <Rect x={badge.x - 12} y={badge.y - 12} width={24} height={24} rx={12} fill={colors.coral} stroke="#FFFFFF" strokeWidth={2} />
          <SvgText fontFamily="BalooBhaijaan2_800ExtraBold" x={badge.x} y={badge.y + 7} fontSize={19} fontWeight="bold" fill="#FFFFFF" textAnchor="middle">
            {badge.text}
          </SvgText>
        </G>
      ) : null}
    </G>
  );
}
