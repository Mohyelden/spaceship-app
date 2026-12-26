import { useLocalSearchParams, useRouter } from 'expo-router';
import { GateGame } from '@/src/components/game/GateGame';

/** 5 × 4 = 20 from the scenario, then new numbers when the solution had to be shown */
const PAIRS = [
  [5, 4],
  [6, 3],
  [7, 4],
  [8, 5],
  [9, 6],
];

/** Prep level · door between phase 1 and phase 2 */
export default function PrepGate() {
  const router = useRouter();
  const { n } = useLocalSearchParams<{ n?: string }>();
  const attempt = Number(n ?? 0);
  const [a, b] = PAIRS[attempt % PAIRS.length];
  return (
    <GateGame
      key={attempt}
      a={a}
      b={b}
      onBack={() => router.replace('/map')}
      onSuccess={() => router.replace('/prep/phase2')}
      onRetry={() => router.replace({ pathname: '/prep/gate', params: { n: String(attempt + 1) } })}
    />
  );
}
