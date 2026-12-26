import { useRouter } from 'expo-router';
import { VideoScreen } from '@/src/components/VideoScreen';

/** Short launch animation of the repaired ship */
export default function FinaleVideo() {
  const router = useRouter();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/finale'));
  return <VideoScreen videoId="finale" canSkip onBack={back} onFinished={back} />;
}
