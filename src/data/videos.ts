import type { VideoSource } from 'expo-video';
import type { VideoId } from '@/src/storage/progress';

/**
 * Mission videos bundled with the app. intro / prep / level1 / level2 have a human voice-over
 * and different shapes (16:9, 9:16, 4:5); `ratio` = width / height sizes the player to fit.
 * finale is music only.
 */
export const VIDEO_SOURCES: Record<VideoId, { source: VideoSource; title: string; ratio: number }> = {
  intro: { source: require('../../assets/videos/intro.mp4'), title: 'قصة سفينة الفضاء', ratio: 16 / 9 },
  prep: { source: require('../../assets/videos/prep.mp4'), title: 'المستوى التمهيدي', ratio: 9 / 16 },
  level1: { source: require('../../assets/videos/level1.mp4'), title: 'المستوى الأول', ratio: 1080 / 1344 },
  level2: { source: require('../../assets/videos/level2.mp4'), title: 'المستوى الثاني', ratio: 9 / 16 },
  finale: { source: require('../../assets/videos/finale.mp4'), title: 'انطلاق سفينة الفضاء', ratio: 9 / 16 },
};
