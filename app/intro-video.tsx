import { useRouter } from 'expo-router';
import { VideoScreen } from '@/src/components/VideoScreen';
import { useGameStore, useStudent } from '@/src/store/gameStore';

/** 1.3 Story video → map. Skip locked the first time only. */
export default function IntroVideo() {
  const router = useRouter();
  const student = useStudent();
  const markVideoSeen = useGameStore((s) => s.markVideoSeen);
  if (!student) return null;

  return (
    <VideoScreen
      videoId="intro"
      canSkip={!!student.videosSeen.intro}
      onFinished={async () => {
        await markVideoSeen('intro');
        router.replace('/map');
      }}
    />
  );
}
