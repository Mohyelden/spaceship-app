import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Celebration } from '@/src/components/Celebration';
import { Button } from '@/src/components/ui/Button';
import { playSound } from '@/src/sound/sounds';
import { starsOf, useGameStore, useStudent } from '@/src/store/gameStore';

export default function PrepComplete() {
  const router = useRouter();
  const student = useStudent();
  const gift = useGameStore((s) => s.lastGift);
  useEffect(() => playSound('win'), []);
  if (!student) return null;

  return (
    <Celebration
      gift={gift}
      stars={starsOf(student)}
      bigStars={1}
      title="أتممت المستوى التمهيدي!"
      message="أحسنت يا قائد الفضاء! أصلحنا المحرك الأول وحصلت على النجمة الأولى ⭐"
    >
      <Button title="انتقل للمستوى الأول: القسمة على رقم واحد" icon="🚀" variant="success" onPress={() => router.replace({ pathname: '/fly', params: { to: 'level1', next: '1' } })} />
      <Button title="بنك المسائل للتدريب الحر" icon="🏦" variant="secondary" size="md" onPress={() => router.replace('/bank/prep')} />
      <Button title="كرر المغامرة" icon="🔁" variant="secondary" size="md" onPress={() => router.replace('/prep/phase1')} />
      <Button title="خريطة المستويات" icon="🗺️" variant="secondary" size="md" onPress={() => router.replace('/map')} />
    </Celebration>
  );
}
