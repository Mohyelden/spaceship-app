import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Celebration } from '@/src/components/Celebration';
import { Button } from '@/src/components/ui/Button';
import { playSound } from '@/src/sound/sounds';
import { starsOf, useGameStore, useStudent } from '@/src/store/gameStore';

export default function Level2Complete() {
  const router = useRouter();
  const student = useStudent();
  const gift = useGameStore((s) => s.lastGift);
  useEffect(() => playSound('win'), []);
  if (!student) return null;

  return (
    <Celebration
      gift={gift}
      stars={starsOf(student)}
      bigStars={3}
      title="أتممت المستوى الثاني!"
      message="أحسنت يا بطل الفضاء! أضأت الشاشات الأربع وأصلحنا المحركات ⭐⭐⭐"
    >
      <Button title="دشّن السفينة" icon="🚀" variant="success" onPress={() => router.replace('/finale')} />
      <Button title="بنك المسائل للتدريب الحر" icon="🏦" variant="secondary" size="md" onPress={() => router.replace('/bank/level2')} />
      <Button title="كرر المغامرة" icon="🔁" variant="secondary" size="md" onPress={() => router.replace('/level2/cabin')} />
      <Button title="خريطة المستويات" icon="🗺️" variant="secondary" size="md" onPress={() => router.replace('/map')} />
    </Celebration>
  );
}
