import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { fonts } from '@/src/theme/typography';
import { Robot, type Mood } from './Art';
import { Icon, plain, type IconName } from './Icon';

export type Tone = 'info' | 'error' | 'success' | 'hint';

const LOOK: Record<Tone, { bg: [string, string]; line: string; fg: string; mood: Mood; icon?: IconName }> = {
  info: { bg: ['#FFFFFF', '#E3EAFF'], line: '#9DB0FF', fg: '#241B66', mood: 'idle' },
  error: { bg: ['#FFF1F2', '#FFD3DA'], line: '#FF6B81', fg: '#8F0E31', mood: 'sad', icon: 'cross' },
  success: { bg: ['#F0FFF3', '#C6F8D2'], line: '#3EDB77', fg: '#06633A', mood: 'happy', icon: 'check' },
  hint: { bg: ['#FFFBE6', '#FFEBA3'], line: '#FFC629', fg: '#7A4300', mood: 'think', icon: 'bulb' },
};

/** The co-pilot speaks: his mood follows what just happened */
export function Feedback({ message, tone = 'info', compact }: { message: string; tone?: Tone; /** short phones */ compact?: boolean }) {
  const t = LOOK[tone];
  const shake = useState(() => new Animated.Value(0))[0];
  const pop = useState(() => new Animated.Value(1))[0];

  useEffect(() => {
    if (tone === 'error') {
      Animated.sequence([10, -10, 7, -7, 0].map((v) => Animated.timing(shake, { toValue: v, duration: 55, useNativeDriver: true }))).start();
    } else {
      pop.setValue(0.86);
      Animated.spring(pop, { toValue: 1, friction: 5, useNativeDriver: true }).start();
    }
  }, [message, tone, shake, pop]);

  return (
    <View style={styles.row} accessibilityLiveRegion="polite">
      <View style={[styles.avatar, compact && { width: 52 }]}>
        <Robot size={compact ? 60 : 86} mood={t.mood} />
      </View>
      <Animated.View style={[styles.bubbleWrap, { transform: [{ translateX: shake }, { scale: pop }] }]}>
        <View style={[styles.tail, { borderColor: t.line, backgroundColor: t.bg[1] }]} />
        <LinearGradient colors={t.bg} style={[styles.bubble, { borderColor: t.line }, compact && styles.small]}>
          <Text style={[styles.text, { color: t.fg }, compact && { fontSize: 15, lineHeight: 21 }]}>{plain(message)}</Text>
          {t.icon ? <Icon name={t.icon} size={compact ? 24 : 32} /> : null}
        </LinearGradient>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6 },
  avatar: { width: 78, alignItems: 'center', marginVertical: -6 },
  bubbleWrap: { flex: 1 },
  bubble: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, borderWidth: 3, borderRadius: 22, paddingVertical: 8, paddingHorizontal: 14, minHeight: 60 },
  small: { minHeight: 48, paddingVertical: 2, borderRadius: 18 },
  tail: { position: 'absolute', right: -7, top: '50%', marginTop: -9, width: 18, height: 18, borderWidth: 3, transform: [{ rotate: '45deg' }] },
  text: { flex: 1, fontFamily: fonts.bold, fontSize: 17, lineHeight: 26, textAlign: 'right', writingDirection: 'rtl' },
});
