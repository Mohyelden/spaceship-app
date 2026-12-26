import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { fonts } from '@/src/theme/typography';
import { EnergyBar } from './GameHud';
import { Icon } from './Icon';
import { PopIn } from './Art';

/** 3 stars + ship repair bar (each level = one third) */
export function StarsProgress({ stars, compact }: { stars: number; compact?: boolean }) {
  const pct = Math.round((stars / 3) * 100);
  return (
    <View style={styles.wrap}>
      <View style={styles.stars}>
        {[0, 1, 2].map((i) => (
          <PopIn key={i} delay={i * 140}>
            <Icon name={i < stars ? 'star' : 'starOff'} size={compact ? 34 : 50} />
          </PopIn>
        ))}
      </View>
      <EnergyBar value={stars / 3} label={`التقدم ${pct}٪`} />
      {!compact ? <Text style={styles.caption}>{pct}٪ من إصلاح السفينة</Text> : null}
    </View>
  );
}

/** number that counts up */
export function CountUp({ to, style }: { to: number; style?: object }) {
  const v = useState(() => new Animated.Value(0))[0];
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = v.addListener(({ value }) => setN(Math.round(value)));
    Animated.timing(v, { toValue: to, duration: 1000, delay: 500, useNativeDriver: false }).start();
    return () => v.removeListener(id);
  }, [v, to]);
  return <Text style={style}>{n}</Text>;
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 4, width: '100%' },
  stars: { flexDirection: 'row-reverse', gap: 8 },
  caption: { fontFamily: fonts.bold, color: '#CFE0FF', fontSize: 15 },
});
