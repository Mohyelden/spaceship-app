import { Image } from 'expo-image';
import type { StyleProp, ImageStyle } from 'react-native';

/** Every icon is a 3D model rendered by /art-studio (no emoji, no glyphs) */
const SRC = {
  star: require('../../../assets/art/icon-star.webp'),
  starOff: require('../../../assets/art/icon-starOff.webp'),
  starSpin: require('../../../assets/art/icon-starSpin.webp'),
  crystal: require('../../../assets/art/icon-crystal.webp'),
  crystalSpin: require('../../../assets/art/icon-crystalSpin.webp'),
  bolt: require('../../../assets/art/icon-bolt.webp'),
  lock: require('../../../assets/art/icon-lock.webp'),
  bulb: require('../../../assets/art/icon-bulb.webp'),
  play: require('../../../assets/art/icon-play.webp'),
  pause: require('../../../assets/art/icon-pause.webp'),
  back: require('../../../assets/art/icon-back.webp'),
  skip: require('../../../assets/art/icon-skip.webp'),
  replay: require('../../../assets/art/icon-replay.webp'),
  sound: require('../../../assets/art/icon-sound.webp'),
  mute: require('../../../assets/art/icon-mute.webp'),
  check: require('../../../assets/art/icon-check.webp'),
  checkWhite: require('../../../assets/art/icon-checkWhite.webp'),
  cross: require('../../../assets/art/icon-cross.webp'),
  erase: require('../../../assets/art/icon-erase.webp'),
  home: require('../../../assets/art/icon-home.webp'),
  map: require('../../../assets/art/icon-map.webp'),
  movie: require('../../../assets/art/icon-movie.webp'),
  chest: require('../../../assets/art/icon-chest.webp'),
  medal: require('../../../assets/art/icon-medal.webp'),
  trophy: require('../../../assets/art/icon-trophy.webp'),
  dice: require('../../../assets/art/icon-dice.webp'),
  search: require('../../../assets/art/icon-search.webp'),
  wrench: require('../../../assets/art/icon-wrench.webp'),
  gear: require('../../../assets/art/icon-gear.webp'),
  ship: require('../../../assets/art/icon-shipIcon.webp'),
  exit: require('../../../assets/art/icon-exit.webp'),
  flag: require('../../../assets/art/icon-flag.webp'),
  fuel: require('../../../assets/art/icon-fuel.webp'),
  heart: require('../../../assets/art/icon-heart.webp'),
  music: require('../../../assets/art/icon-music.webp'),
  musicOff: require('../../../assets/art/icon-musicOff.webp'),
  laser: require('../../../assets/art/icon-laser.webp'),
  shield: require('../../../assets/art/icon-shield.webp'),
} as const;

export type IconName = keyof typeof SRC;

export function Icon({ name, size = 28, style }: { name: IconName; size?: number; style?: StyleProp<ImageStyle> }) {
  return <Image source={SRC[name]} style={[{ width: size, height: size }, style]} contentFit="contain" accessible={false} />;
}

/** Old symbols used inside the texts → their 3D icon */
const EMOJI: [string, IconName][] = [
  ['🚀', 'ship'], ['🎬', 'movie'], ['🔁', 'replay'], ['🔄', 'replay'], ['🏦', 'chest'], ['🗺', 'map'], ['🏠', 'home'],
  ['🎲', 'dice'], ['🔍', 'search'], ['⭐', 'star'], ['🌟', 'star'], ['⚡', 'bolt'], ['👋', 'exit'], ['⏭', 'skip'],
  ['💡', 'bulb'], ['🔒', 'lock'], ['❌', 'cross'], ['✅', 'check'], ['🏅', 'medal'], ['🔇', 'mute'], ['🔊', 'sound'],
  ['▶', 'play'], ['❚❚', 'pause'], ['→', 'back'], ['🛠', 'wrench'], ['🎉', 'trophy'], ['📤', 'exit'], ['🏁', 'flag'],
];

export const iconOf = (s?: string): IconName | null => (s ? EMOJI.find(([e]) => s.includes(e))?.[1] ?? null : null);

/** Text without any emoji / dingbats */
export const plain = (s: string) =>
  s
    .replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B00-\u2BFF\uFE0F\u25B6\u275A]/gu, '')
    .replace(/ {2,}/g, ' ')
    .replace(/ ([!.،؟])/g, '$1')
    .trim();
