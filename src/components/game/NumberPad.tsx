import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { buzz } from '@/src/fx/haptics';
import { playSound } from '@/src/sound/sounds';
import { fonts } from '@/src/theme/typography';
import { Gloss, type GlossTone } from '../ui/Gloss';
import { Icon, type IconName } from '../ui/Icon';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];

/** Big 3D console keys: 2 rows of digits + delete + check */
export function NumberPad({
  value,
  onChange,
  onSubmit,
  disabled,
  maxLength = 4,
  lit,
  compact,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
  maxLength?: number;
  /** hint 2: only these keys stay lit and usable */
  lit?: Set<string> | null;
  /** short phones */
  compact?: boolean;
}) {
  const press = (k: string) => {
    if (disabled) return;
    if (value.length >= maxLength) return;
    playSound('tap');
    buzz.tap();
    onChange(value === '0' ? k : value + k);
  };
  const off = disabled || !value;

  return (
    <View style={styles.wrap}>
      <View style={styles.grid}>
        {KEYS.map((k) => {
          const dark = !!lit && !lit.has(k);
          return (
            <Pressable key={k} onPress={() => press(k)} disabled={disabled || dark} accessibilityRole="button" accessibilityLabel={k} style={[styles.key, (dark || disabled) && { opacity: dark ? 0.22 : 0.5 }]}>
              {({ pressed }) => (
                <Gloss tone={lit?.has(k) ? 'mint' : 'white'} radius={18} depth={6} pressed={pressed} faceStyle={{ height: compact ? 39 : 48 }}>
                  <Text style={[styles.keyText, compact && { fontSize: 25, lineHeight: 35 }]}>{k}</Text>
                </Gloss>
              )}
            </Pressable>
          );
        })}
      </View>
      <View style={styles.actions}>
        <Action label="مسح" icon="erase" tone="peach" flex={1} h={compact ? 40 : 50} disabled={off} onPress={() => { playSound('drop'); onChange(value.slice(0, -1)); }} />
        <Action label="تحقق" icon="checkWhite" tone="mint" flex={1.7} h={compact ? 40 : 50} disabled={off} onPress={onSubmit} />
      </View>
    </View>
  );
}

function Action({ label, icon, tone, flex, h, disabled, onPress }: { label: string; icon: IconName; tone: GlossTone; flex: number; h: number; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} style={{ flex }}>
      {({ pressed }) => (
        <Gloss tone={disabled ? 'slate' : tone} radius={20} depth={6} pressed={pressed} faceStyle={[styles.action, { height: h }]}>
          <Text style={[styles.actionText, disabled && { color: '#A9B4F2' }]}>{label}</Text>
          <Icon name={icon} size={34} style={disabled ? { opacity: 0.45 } : undefined} />
        </Gloss>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 7 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
  key: { width: '17.9%' },
  keyText: { fontFamily: fonts.black, fontSize: 30, color: '#33209C', lineHeight: 43 },
  actions: { flexDirection: 'row', gap: 8 },
  action: { flexDirection: 'row-reverse', gap: 8 },
  actionText: { fontFamily: fonts.black, fontSize: 23, lineHeight: 34, color: '#FFFFFF', textShadowColor: 'rgba(0,40,20,0.7)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 1 },
});
