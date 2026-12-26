import { type ReactNode, useEffect, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { playSound } from '@/src/sound/sounds';
import { colors } from '@/src/theme/colors';
import { fonts } from '@/src/theme/typography';
import { Gloss, type GlossTone } from './Gloss';
import { Icon, iconOf, plain, type IconName } from './Icon';

type Variant = 'primary' | 'success' | 'secondary' | 'light' | 'danger';
const LOOK: Record<Variant, { tone: GlossTone; fg: string; shade: string }> = {
  primary: { tone: 'sun', fg: '#5A2A00', shade: 'rgba(255,255,255,0.55)' },
  success: { tone: 'mint', fg: '#FFFFFF', shade: 'rgba(0,80,40,0.7)' },
  secondary: { tone: 'slate', fg: '#FFFFFF', shade: 'rgba(10,12,50,0.7)' },
  light: { tone: 'white', fg: colors.ink, shade: 'rgba(255,255,255,0.8)' },
  danger: { tone: 'coral', fg: '#FFFFFF', shade: 'rgba(90,0,30,0.7)' },
};

type Props = {
  title: string;
  onPress?: () => void;
  disabled?: boolean;
  variant?: Variant;
  size?: 'lg' | 'md' | 'sm';
  /** symbol in the text or here is drawn as its 3D icon */
  icon?: string;
  style?: ViewStyle;
  right?: ReactNode;
  accessibilityLabel?: string;
};

/** Big glossy 3D button: sinks when pressed, a light sweeps over the main ones */
export function Button({ title, onPress, disabled, variant = 'primary', size = 'lg', icon, style, right, accessibilityLabel }: Props) {
  const look = LOOK[variant];
  const { tone, fg, shade } = disabled ? { ...LOOK.secondary, fg: '#B9C3FA' } : look;
  const h = size === 'lg' ? 60 : size === 'md' ? 52 : 44;
  const { width } = useWindowDimensions();
  const long = plain(title).length > 21 && width < 430;
  const fs = (size === 'lg' ? 21 : size === 'md' ? 18 : 15) - (long ? (width < 350 ? 6 : width < 380 ? 4 : 3) : 0);
  const ic = iconOf(icon) ?? iconOf(title);
  const label = plain(title);
  return (
    <Pressable
      onPress={() => {
        playSound('tap');
        onPress?.();
      }}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled }}
      style={style}
    >
      {({ pressed }) => (
        <View>
        <Gloss tone={tone} radius={size === 'sm' ? 16 : 22} depth={size === 'sm' ? 5 : 7} pressed={pressed} faceStyle={[styles.face, { minHeight: h }, ic && { paddingRight: h * 1.02, paddingLeft: right || long ? 10 : h * 0.4 }]}>
          {!disabled && (variant === 'success' || variant === 'primary') && size === 'lg' ? <Sweep /> : null}
          <Text style={[styles.label, { color: fg, fontSize: fs, lineHeight: fs * 1.45, textShadowColor: shade }]} numberOfLines={2}>
            {label}
          </Text>
          {right}
        </Gloss>
        {ic ? (
          <View pointerEvents="none" style={[styles.pop, { right: h * 0.06, width: h * 1.02, bottom: pressed ? 1 : 5 }]}>
            <Wiggle on={!disabled && size === 'lg'}>
              <Icon name={ic} size={h * 1.02} style={disabled ? { opacity: 0.55 } : undefined} />
            </Wiggle>
          </View>
        ) : null}
        </View>
      )}
    </Pressable>
  );
}

/** main buttons wave their icon now and then */
function Wiggle({ on, children }: { on: boolean; children: ReactNode }) {
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    if (!on) return;
    const loop = Animated.loop(Animated.sequence([Animated.delay(1500), Animated.timing(v, { toValue: 1, duration: 700, easing: Easing.linear, useNativeDriver: true }), Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true })]));
    loop.start();
    return () => loop.stop();
  }, [on, v]);
  return (
    <Animated.View style={{ transform: [{ rotate: v.interpolate({ inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1], outputRange: ['0deg', '-13deg', '11deg', '-8deg', '5deg', '0deg'] }) }, { scale: v.interpolate({ inputRange: [0, 0.3, 1], outputRange: [1, 1.14, 1] }) }] }}>
      {children}
    </Animated.View>
  );
}

function Sweep() {
  const v = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([Animated.delay(1600), Animated.timing(v, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true })]));
    loop.start();
    return () => loop.stop();
  }, [v]);
  return <Animated.View pointerEvents="none" style={[styles.sweep, { transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-160, 620] }) }, { rotate: '18deg' }] }]} />;
}

/** Round 3D icon button (back, mute, play…) */
export function IconButton({
  icon,
  onPress,
  label,
  disabled,
  size = 50,
  tone = 'sea',
}: {
  icon: IconName;
  onPress?: () => void;
  label: string;
  disabled?: boolean;
  size?: number;
  tone?: GlossTone;
}) {
  return (
    <Pressable
      onPress={() => {
        playSound('tap');
        onPress?.();
      }}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={{ opacity: disabled ? 0.4 : 1 }}
    >
      {({ pressed }) => (
        <Gloss tone={tone} radius={size * 0.36} depth={5} pressed={pressed} style={{ width: size, height: size + 3 }}>
          <View>
            <Icon name={icon} size={size * 0.62} />
          </View>
        </Gloss>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  face: { flexDirection: 'row-reverse', paddingHorizontal: 16, paddingVertical: 5, gap: 10 },
  label: { fontFamily: fonts.black, textAlign: 'center', flexShrink: 1, textShadowOffset: { width: 0, height: 1.5 }, textShadowRadius: 1 },
  pop: { position: 'absolute', alignItems: 'center' },
  sweep: { position: 'absolute', left: 0, top: -30, bottom: -30, width: 46, backgroundColor: 'rgba(255,255,255,0.38)' },
});
