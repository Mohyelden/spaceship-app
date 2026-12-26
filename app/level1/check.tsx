import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo } from 'react';
import { ReverseCheck } from '@/src/components/game/ReverseCheck';
import { makePhase1 } from '@/src/data/problems/prep';
import { useGameStore } from '@/src/store/gameStore';

/** Level 1 · inverse check of the problem just solved, before the star is given */
export default function Level1Check() {
  const router = useRouter();
  const completeLevel = useGameStore((s) => s.completeLevel);
  const { dividend, divisor, n } = useLocalSearchParams<{ dividend?: string; divisor?: string; n?: string }>();
  const problem = useMemo(() => makePhase1(Number(dividend) || 625, Number(divisor) || 5), [dividend, divisor]);
  return (
    <ReverseCheck
      problem={problem}
      onBack={() => router.replace('/map')}
      onRetry={() => router.replace({ pathname: '/level1/cabin', params: { n: String(Number(n ?? 0) + 1) } })}
      onSuccess={async () => {
        await completeLevel('level1');
        router.replace('/level1/complete');
      }}
    />
  );
}
