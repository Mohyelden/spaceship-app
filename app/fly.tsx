import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { Confetti, Rays } from '@/src/components/Celebration';
import { PopIn, Robot } from '@/src/components/ui/Art';
import { Button } from '@/src/components/ui/Button';
import { Panel } from '@/src/components/ui/Gloss';
import { Icon } from '@/src/components/ui/Icon';
import { Screen } from '@/src/components/ui/Screen';
import { CountUp } from '@/src/components/ui/StarsProgress';
import { Title3D } from '@/src/components/ui/Title3D';
import { QUESTIONS } from '@/src/flight/course';
import { FlightGame, type FlightResult } from '@/src/flight/FlightGame';
import { playSound } from '@/src/sound/sounds';
import type { LevelId } from '@/src/storage/progress';
import { FLIGHT_FUEL, START_FUEL, useGameStore, useStudent } from '@/src/store/gameStore';
import { fonts } from '@/src/theme/typography';

/**
 * The chase between two planets (`next=1`: goes on to the level's video, may be skipped)
 * or a free star race from the map (burns fuel earned by right answers).
 */
export default function Fly() {
  const router = useRouter();
  const student = useStudent();
  const { to, next } = useLocalSearchParams<{ to?: string; next?: string }>();
  const level: LevelId = to === 'level1' || to === 'level2' ? to : 'prep';
  const finishRace = useGameStore((s) => s.finishRace);
  const burnFuel = useGameStore((s) => s.burnFuel);
  const [run, setRun] = useState(0);
  const [result, setResult] = useState<(FlightResult & { stars: number; prize: number; record: boolean }) | null>(null);
  if (!student) return null;

  const after = (next ? `/${level}/video` : '/map') as Href;
  const done = (r: FlightResult) => {
    const prize = r.gems + r.right * 5;
    const record = finishRace(r.score, prize);
    setResult({ ...r, prize, record, stars: r.right >= QUESTIONS - 1 ? 3 : r.right >= 4 ? 2 : 1 });
    playSound('win');
  };

  if (!result) return <FlightGame key={run} level={level} onDone={done} onExit={() => router.replace(after)} exitLabel={next ? 'تخطي' : 'رجوع'} />;

  const fuel = student.fuel ?? START_FUEL;
  return (
    <Screen scroll center>
      <Confetti count={28} />
      <View style={styles.wrap}>
        <View style={styles.stage}>
          <Rays size={380} />
          {[0, 1, 2].map((i) => (
            <PopIn key={i} delay={200 + i * 300} from={3} style={{ marginBottom: i === 1 ? 26 : 0, marginHorizontal: -4 }}>
              <Icon name={i < result.stars ? 'starSpin' : 'starOff'} size={i === 1 ? 128 : 94} />
            </PopIn>
          ))}
        </View>
        <Title3D text={result.record ? 'رقم قياسي جديد!' : 'وصلت الكوكب!'} size={36} color="#FFE66B" edge="#FF7A00" outline="#4A1200" />
        <Panel style={{ width: '100%' }} bodyStyle={styles.card}>
          <Robot size={92} mood="happy" />
          <View style={{ flex: 1, gap: 4 }}>
            <Line icon="check" label="إجابات صحيحة" value={`${result.right} / ${QUESTIONS}`} />
            <Line icon="trophy" label="النقاط" value={String(result.score)} />
            <View style={styles.line}>
              <Icon name="crystalSpin" size={34} />
              <Text style={styles.label}>كريستالات</Text>
              <CountUp to={result.prize} style={styles.value} />
            </View>
          </View>
        </Panel>
        <View style={{ width: '100%', gap: 10 }}>
          <Button title={next ? 'ابدأ المهمة' : 'العودة للخريطة'} icon={next ? '🎬' : '🗺'} variant="success" onPress={() => router.replace(after)} />
          {next ? null : (
            <Button
              title={fuel >= FLIGHT_FUEL ? 'سباق جديد' : 'جاوب على مسائل لتملأ الوقود'}
              icon="🏁"
              size="md"
              disabled={fuel < FLIGHT_FUEL}
              onPress={() => {
                if (!burnFuel()) return;
                setResult(null);
                setRun((r) => r + 1);
              }}
            />
          )}
        </View>
      </View>
    </Screen>
  );
}

function Line({ icon, label, value }: { icon: 'check' | 'trophy'; label: string; value: string }) {
  return (
    <View style={styles.line}>
      <Icon name={icon} size={34} />
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 12, paddingVertical: 8 },
  stage: { height: 180, width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  card: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, padding: 12 },
  line: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 16, paddingHorizontal: 10, minHeight: 42 },
  label: { flex: 1, textAlign: 'right', fontFamily: fonts.bold, color: '#DDE6FF', fontSize: 17, lineHeight: 26 },
  value: { fontFamily: fonts.black, color: '#FFE66B', fontSize: 22, lineHeight: 32, writingDirection: 'ltr' },
});
