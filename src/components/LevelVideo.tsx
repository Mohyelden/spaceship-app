import { useRouter, type Href } from 'expo-router';
import type { VideoId } from '@/src/storage/progress';
import { useGameStore, useStudent } from '@/src/store/gameStore';
import { VideoScreen } from './VideoScreen';

/** Level explainer video: skip locked first time, auto-continue to the live game */
export function LevelVideo({ id, next }: { id: VideoId; next: Href }) {
  const router = useRouter();
  const student = useStudent();
  const markVideoSeen = useGameStore((s) => s.markVideoSeen);
  if (!student) return null;

  return (
    <VideoScreen
      videoId={id}
      canSkip={!!student.videosSeen[id]}
      onBack={() => router.replace('/map')}
      onFinished={async () => {
        await markVideoSeen(id);
        router.replace(next);
      }}
    />
  );
}
