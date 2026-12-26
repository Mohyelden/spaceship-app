import { create } from 'zustand';
import type { HintMode } from '@/src/config/env';
import {
  defaultSave,
  loadSave,
  newStudent,
  writeSave,
  type LevelId,
  type SaveData,
  type SkinId,
  type StatKey,
  type Stats,
  type StudentProgress,
  type VideoId,
} from '@/src/storage/progress';

type GameStore = {
  hydrated: boolean;
  save: SaveData;
  /** The player on this device (set as soon as the save is loaded – there is no login screen) */
  code: string | null;

  hydrate: () => Promise<void>;
  setHintMode: (mode: HintMode) => Promise<void>;
  markVideoSeen: (id: VideoId) => Promise<void>;
  completeLevel: (level: LevelId) => Promise<void>;
  /** crystals really given by the last completeLevel (0 when the level was replayed) */
  lastGift: number;
  addXp: (amount: number, badge?: string) => Promise<void>;
  addCrystals: (amount: number) => void;
  /** a right answer: crystals + one unit of fuel */
  reward: (crystals: number) => void;
  /** false = not enough fuel */
  burnFuel: () => boolean;
  /** true = new record */
  finishRace: (score: number, crystals: number) => boolean;
  toggleMusic: () => void;
  /** wear a skin; buys it first when `price` is given. false = not enough crystals */
  wearSkin: (skin: SkinId, price?: number) => boolean;
  track: (key: StatKey, field: keyof Stats, by?: number) => void;
  resetStudent: (code: string) => Promise<void>;
};

export const PLAYER = 'PLAYER';
/** crystal gift for finishing a level the first time */
export const LEVEL_CRYSTALS = 50;
/** fuel: a new player can race once at once, then answers fill the tank */
export const START_FUEL = 5, FLIGHT_FUEL = 5, MAX_FUEL = 30;

let persistTimer: ReturnType<typeof setTimeout> | null = null;

export const useGameStore = create<GameStore>((set, get) => {
  const persistNow = async () => writeSave(get().save);
  const persistSoon = () => {
    if (persistTimer) clearTimeout(persistTimer);
    persistTimer = setTimeout(() => {
      persistTimer = null;
      writeSave(get().save);
    }, 400);
  };

  const updateStudent = (fn: (s: StudentProgress) => StudentProgress) => {
    const { code, save } = get();
    if (!code || !save.students[code]) return;
    set({
      save: { ...save, students: { ...save.students, [code]: fn(save.students[code]) } },
    });
  };

  return {
    hydrated: false,
    save: defaultSave(),
    code: null,

    hydrate: async () => {
      const save = await loadSave();
      // keep the progress of whoever played last on this device, else start a fresh player
      const code = save.lastCode && save.students[save.lastCode] ? save.lastCode : PLAYER;
      const player = save.students[code] ?? newStudent(code);
      set({
        code,
        hydrated: true,
        save: {
          ...save,
          lastCode: code,
          students: { ...save.students, [code]: { ...player, logins: player.logins + 1, lastLoginAt: Date.now() } },
        },
      });
      await persistNow();
    },

    setHintMode: async (mode) => {
      set({ save: { ...get().save, hintMode: mode } });
      await persistNow();
    },

    markVideoSeen: async (id) => {
      updateStudent((s) => ({ ...s, videosSeen: { ...s.videosSeen, [id]: true } }));
      await persistNow();
    },

    lastGift: 0,
    completeLevel: async (level) => {
      const id = get().save.lastCode;
      set({ lastGift: id && get().save.students[id]?.completed[level] ? 0 : LEVEL_CRYSTALS });
      updateStudent((s) =>
        s.completed[level] ? s : { ...s, completed: { ...s.completed, [level]: true }, xp: s.xp + 50, crystals: (s.crystals ?? 0) + LEVEL_CRYSTALS }
      );
      await persistNow();
    },

    addXp: async (amount, badge) => {
      updateStudent((s) => ({
        ...s,
        xp: s.xp + amount,
        badges: badge && !s.badges.includes(badge) ? [...s.badges, badge] : s.badges,
      }));
      persistSoon();
    },

    addCrystals: (amount) => {
      updateStudent((s) => ({ ...s, crystals: (s.crystals ?? 0) + amount }));
      persistSoon();
    },

    reward: (crystals) => {
      updateStudent((s) => ({ ...s, crystals: (s.crystals ?? 0) + crystals, fuel: Math.min(MAX_FUEL, (s.fuel ?? START_FUEL) + 1) }));
      persistSoon();
    },

    burnFuel: () => {
      const { code, save } = get();
      const fuel = (code ? save.students[code]?.fuel : undefined) ?? START_FUEL;
      if (fuel < FLIGHT_FUEL) return false;
      updateStudent((s) => ({ ...s, fuel: fuel - FLIGHT_FUEL }));
      persistSoon();
      return true;
    },

    finishRace: (score, crystals) => {
      const { code, save } = get();
      const best = (code ? save.students[code]?.best : 0) ?? 0;
      updateStudent((s) => ({ ...s, crystals: (s.crystals ?? 0) + crystals, best: Math.max(best, score) }));
      persistSoon();
      return score > best;
    },

    toggleMusic: () => {
      set({ save: { ...get().save, musicOff: !get().save.musicOff } });
      persistSoon();
    },

    wearSkin: (skin, price) => {
      const { code, save } = get();
      const st = code ? save.students[code] : null;
      if (!st) return false;
      const owned = skin === 'classic' || !!st.skins?.includes(skin);
      if (!owned && (price === undefined || (st.crystals ?? 0) < price)) return false;
      updateStudent((s) => ({
        ...s,
        skin,
        skins: owned ? s.skins : [...(s.skins ?? []), skin],
        crystals: owned ? s.crystals : (s.crystals ?? 0) - (price ?? 0),
      }));
      persistSoon();
      return true;
    },

    track: (key, field, by = 1) => {
      updateStudent((s) => ({
        ...s,
        stats: { ...s.stats, [key]: { ...s.stats[key], [field]: s.stats[key][field] + by } },
      }));
      persistSoon();
    },

    resetStudent: async (code) => {
      const { save } = get();
      if (!save.students[code]) return;
      const fresh = { ...newStudent(code), logins: save.students[code].logins };
      set({ save: { ...save, students: { ...save.students, [code]: fresh } } });
      await persistNow();
    },
  };
});

/* ---------- selectors ---------- */

export function useStudent(): StudentProgress | null {
  return useGameStore((s) => (s.code ? s.save.students[s.code] ?? null : null));
}

export function useSkin(): SkinId {
  return useStudent()?.skin ?? 'classic';
}

export function useHintMode(): HintMode {
  return useGameStore((s) => s.save.hintMode);
}

export function starsOf(st: StudentProgress | null): number {
  if (!st) return 0;
  return (st.completed.prep ? 1 : 0) + (st.completed.level1 ? 1 : 0) + (st.completed.level2 ? 1 : 0);
}

export function isUnlocked(st: StudentProgress | null, level: LevelId): boolean {
  if (!st) return level === 'prep';
  if (level === 'prep') return true;
  if (level === 'level1') return st.completed.prep;
  return st.completed.level1;
}
