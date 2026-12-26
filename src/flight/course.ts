import type { LevelId } from '@/src/storage/progress';

export type Question = { ask: string; full: string; options: [number, number, number]; right: number };
export type Item = { id: number; kind: 'gem' | 'rock' | 'gate'; d: number; lane: number; q: number; rock: number };

export const QUESTIONS = 7;
/** distance between two portals */
export const SEG = 34;
export const gateAt = (q: number) => 22 + (q + 1) * SEG;
export const FINISH = gateAt(QUESTIONS - 1) + 14;

const int = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
const pick = <T,>(l: T[]) => l[int(0, l.length - 1)];

/** Times-table facts: exactly what long division needs at speed */
export function makeQuestions(level: LevelId): Question[] {
  const seen = new Set<string>(), out: Question[] = [];
  while (out.length < QUESTIONS) {
    const big = level === 'level2' && Math.random() < 0.55;
    const a = big ? pick([11, 12, 15, 20, 21, 23, 25]) : int(level === 'prep' ? 2 : 3, 9);
    const b = big ? int(2, 4) : int(2, 9);
    const key = [a, b].sort().join('x');
    if (seen.has(key)) continue;
    seen.add(key);
    const div = out.length % 2 === 1;
    const right = div ? b : a * b;
    const near = div ? [b + 1, b - 1, b + 2] : [a * b + a, a * b - a, a * b + b, a * b + 1, a * b - 2];
    const wrong = [...new Set(near)].filter((n) => n > 0 && n !== right).sort(() => Math.random() - 0.5).slice(0, 2);
    const options = [right, ...wrong].sort(() => Math.random() - 0.5) as [number, number, number];
    const left = div ? `${a * b} ÷ ${a}` : `${a} × ${b}`;
    out.push({ ask: `${left} = ?`, full: `${left} = ${right}`, options, right: options.indexOf(right) - 1 });
  }
  return out;
}

/** gems lead the way around the rocks, three portals close every segment */
export function makeCourse(): Item[] {
  const items: Item[] = [];
  let id = 0;
  for (let q = 0; q < QUESTIONS; q++) {
    const start = gateAt(q) - SEG;
    let lane = int(-1, 1);
    const spots = q === 0 ? [10, 17] : [6, 12, 18];
    spots.forEach((off, k) => {
      for (let g = 0; g < 3; g++) items.push({ id: id++, kind: 'gem', d: start + off + g * 1.5, lane, q, rock: 0 });
      const others = [-1, 0, 1].filter((l) => l !== lane);
      if (q > 0 || k > 0) items.push({ id: id++, kind: 'rock', d: start + off + 1.5, lane: pick(others), q, rock: 1 + (id % 2) });
      if (q > 3 && k === 1) for (const l of others) if (!items.some((i) => i.kind === 'rock' && i.d === start + off + 1.5 && i.lane === l)) items.push({ id: id++, kind: 'rock', d: start + off + 1.5, lane: l, q, rock: 1 + (id % 2) });
      lane = pick(others);
    });
    for (const l of [-1, 0, 1]) items.push({ id: id++, kind: 'gate', d: gateAt(q), lane: l, q, rock: 0 });
  }
  return items;
}
