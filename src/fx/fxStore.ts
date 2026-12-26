import { create } from 'zustand';
import type { LevelId } from '@/src/storage/progress';

export type FxEvent = { id: number; kind: 'correct' | 'wrong'; combo: number; gain: number };

type FxStore = {
  /** correct answers in a row – only a reward on top, it never changes the hints or the research statistics */
  combo: number;
  event: FxEvent | null;
  correct: () => number;
  wrong: () => void;
  resetCombo: () => void;
  /** thief shown on the "versus" card */
  foe: LevelId | null;
  versus: (foe: LevelId | null) => void;
};

let id = 0;

export const useFx = create<FxStore>((set, get) => ({
  combo: 0,
  event: null,
  correct: () => {
    const combo = get().combo + 1;
    const gain = 5 + Math.min(combo - 1, 5);
    set({ combo, event: { id: ++id, kind: 'correct', combo, gain } });
    return gain;
  },
  wrong: () => set({ combo: 0, event: { id: ++id, kind: 'wrong', combo: 0, gain: 0 } }),
  resetCombo: () => set({ combo: 0 }),
  foe: null,
  versus: (foe) => set({ foe }),
}));
