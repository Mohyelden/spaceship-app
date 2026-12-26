import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { fonts } from '@/src/theme/typography';
import { Gloss } from './Gloss';
import { Icon } from './Icon';

/**
 * «مساعدة» — on-demand group only.
 * Dim & disabled until the 2nd consecutive error on the current step; then it glows and pulses.
 */
export function HelpButton({ enabled, onPress }: { enabled: boolean; onPress: () => void }) {
  const pulse = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    if (!enabled) {
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 480, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 480, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [enabled, pulse]);

  return (
    <Animated.View style={{ transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }) }] }}>
      <Pressable onPress={onPress} disabled={!enabled} accessibilityRole="button" accessibilityLabel="طلب المساعدة" accessibilityState={{ disabled: !enabled }} hitSlop={6}>
        {({ pressed }) => (
          <Gloss tone={enabled ? 'sun' : 'slate'} radius={18} depth={5} pressed={pressed} faceStyle={styles.face} style={{ opacity: enabled ? 1 : 0.75 }}>
            <View style={{ opacity: enabled ? 1 : 0.4 }}>
              <Icon name="bulb" size={32} />
            </View>
            <Text style={[styles.label, { color: enabled ? '#5A2A00' : '#AEB8F5' }]}>مساعدة</Text>
          </Gloss>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  face: { flexDirection: 'row-reverse', gap: 3, paddingHorizontal: 9, height: 45 },
  label: { fontFamily: fonts.black, fontSize: 15 },
});
