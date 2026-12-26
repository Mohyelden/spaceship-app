import type { LevelId, StatKey } from '@/src/storage/progress';

/** Every engine was drained by an energy thief. Solving = blasting; the maths itself never changes. */
export const FOES: Record<LevelId, { name: string; img: number; hurt: number; color: string; dark: string }> = {
  prep: {
    name: 'شفّاط',
    img: require('../../assets/art/foe-prep.webp'),
    hurt: require('../../assets/art/foe-prepHurt.webp'),
    color: '#8BFF3D',
    dark: '#0E6B34',
  },
  level1: {
    name: 'زعبور',
    img: require('../../assets/art/foe-level1.webp'),
    hurt: require('../../assets/art/foe-level1Hurt.webp'),
    color: '#FF5C8A',
    dark: '#8A1240',
  },
  level2: {
    name: 'الملك ظلمون',
    img: require('../../assets/art/foe-level2.webp'),
    hurt: require('../../assets/art/foe-level2Hurt.webp'),
    color: '#B98BFF',
    dark: '#3F0FA6',
  },
};

export const foeOf = (stat: StatKey): LevelId => (stat === 'bank' ? 'level1' : stat);
