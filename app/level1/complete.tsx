import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Celebration } from '@/src/components/Celebration';
import { Button } from '@/src/components/ui/Button';
import { playSound } from '@/src/sound/sounds';
import { starsOf, useGameStore, useStudent } from '@/src/store/gameStore';

export default function Level1Complete() {
  const router = useRouter();
  const student = useStudent();
  const gift = useGameStore((s) => s.lastGift);
  useEffect(() => playSound('win'), []);
  if (!student) return null;

  return (
    <Celebration
      gift={gift}
      stars={starsOf(student)}
      bigStars={2}
      title="أتممت المستوى الأول!"
      message="إنجاز رائع يا بطل! أصلحنا المحرك الثاني وحصلت على النجمة الثانية ⭐⭐"
    >
      <Button title="انتقل للمستوى الثاني: القسمة على رقمين" icon="🚀" variant="success" onPress={() => router.replace({ pathname: '/fly', params: { to: 'level2', next: '1' } })} />
      <Button title="بنك المسائل للتدريب الحر" icon="🏦" variant="secondary" size="md" onPress={() => router.replace('/bank/level1')} />
      <Button title="كرر المغامرة" icon="🔁" variant="secondary" size="md" onPress={() => router.replace('/level1/cabin')} />
      <Button title="خريطة المستويات" icon="🗺️" variant="secondary" size="md" onPress={() => router.replace('/map')} />
    </Celebration>
  );
}
