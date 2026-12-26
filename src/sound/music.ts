import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { AppState, Platform } from 'react-native';

export type Track = 'menu' | 'battle';
const SRC: Record<Track, number> = {
  menu: require('../../assets/sounds/music-menu.wav'),
  battle: require('../../assets/sounds/music-battle.wav'),
};
const players: Partial<Record<Track, AudioPlayer>> = {};
let current: Track | null = null;
let muted = false;
let away = false;

function sync() {
  for (const t of ['menu', 'battle'] as const) {
    try {
      const on = !muted && !away && current === t;
      if (on) {
        let p = players[t];
        if (!p) {
          p = createAudioPlayer(SRC[t]);
          p.loop = true;
          p.volume = t === 'menu' ? 0.22 : 0.18;
          players[t] = p;
        }
        p.play();
      } else players[t]?.pause();
    } catch {
      // music is a bonus
    }
  }
}

/** background loop of the current place (null while a video talks) */
export function setTrack(t: Track | null) {
  if (t === current) return;
  current = t;
  sync();
}
export function setMusicMuted(m: boolean) {
  muted = m;
  sync();
}

// silent as soon as the child leaves the game
AppState.addEventListener('change', (s) => {
  away = s !== 'active';
  sync();
});

// browsers only allow sound after the first touch
if (Platform.OS === 'web' && typeof document !== 'undefined') document.addEventListener('pointerdown', () => sync(), { once: true });
