import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRoom } from '@/src/components/ui/useRoom';
import { arenaH } from '@/src/battle/BattleHud';
import { Versus } from '@/src/battle/Versus';
import { Icon } from '@/src/components/ui/Icon';
import { Title3D } from '@/src/components/ui/Title3D';
import { useFx, type FxEvent } from './fxStore';

const CHEERS = ['رائع!', 'ممتاز!', 'أحسنت!', 'يا بطل!', 'مذهل!'];
const SPARKS = ['#FFE66B', '#7FE3FF', '#FF8FD8', '#7DF58E', '#FFFFFF'];

/** Sits above every screen: answer bursts, flying crystals, red flash. Never catches touches. */
export function FxLayer() {
  const event = useFx((s) => s.event);
  const foe = useFx((s) => s.foe);
  const [clear] = useState(() => () => useFx.getState().versus(null));
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {foe ? <Versus key={foe} foe={foe} onDone={clear} /> : null}
      {event ? event.kind === 'correct' ? <Burst key={event.id} e={event} /> : <Flash key={event.id} /> : null}
    </View>
  );
}

function useOnce(ms: number) {
  const v = useState(() => new Animated.Value(0))[0];
  const [on, setOn] = useState(true);
  useEffect(() => {
    const a = Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: true });
    a.start(({ finished }) => finished && setOn(false));
    return () => a.stop();
  }, [v, ms]);
  return [v, on] as const;
}

function Flash() {
  const [v, on] = useOnce(520);
  if (!on) return null;
  return <Animated.View style={[StyleSheet.absoluteFill, styles.flash, { opacity: v.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.75, 0] }) }]} />;
}

function Burst({ e }: { e: FxEvent }) {
  const { width: w } = useWindowDimensions();
  const { height: room } = useRoom();
  const insets = useSafeAreaInsets();
  const [v, on] = useOnce(1250);
  const [bits] = useState(() =>
    Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2 + Math.random() * 0.3, d = 50 + Math.random() * 70;
      return { x: Math.cos(a) * d, y: Math.sin(a) * d, s: 7 + Math.random() * 9, c: SPARKS[i % SPARKS.length] };
    })
  );
  if (!on) return null;
  // the purse: left end of the centred HUD column
  const col = Math.min(w, w >= 820 ? 1000 : 560);
  const x0 = (w - col) / 2, A = arenaH(room);
  const cx = x0 + A * 0.85, cy = Math.max(insets.top, 10) + 46 + A / 2; // on the thief
  const tx = x0 + 34, ty = Math.max(insets.top, 10) + 22; // the purse
  return (
    <>
      {bits.map((b, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute', left: cx - b.s / 2, top: cy - b.s / 2, width: b.s, height: b.s, borderRadius: i % 3 ? b.s : 2, backgroundColor: b.c,
            opacity: v.interpolate({ inputRange: [0, 0.05, 0.4, 0.55], outputRange: [0, 1, 1, 0], extrapolate: 'clamp' }),
            transform: [
              { translateX: v.interpolate({ inputRange: [0, 0.5], outputRange: [0, b.x], extrapolate: 'clamp' }) },
              { translateY: v.interpolate({ inputRange: [0, 0.3, 0.55], outputRange: [0, b.y * 0.85, b.y + 40], extrapolate: 'clamp' }) },
            ],
          }}
        />
      ))}
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2, sx = Math.cos(a) * 44, sy = Math.sin(a) * 30, t0 = 0.34 + i * 0.05;
        return (
          <Animated.View
            key={`c${i}`}
            style={{
              position: 'absolute', left: cx - 15, top: cy - 15,
              opacity: v.interpolate({ inputRange: [0, 0.06, t0 + 0.34, t0 + 0.4], outputRange: [0, 1, 1, 0], extrapolate: 'clamp' }),
              transform: [
                { translateX: v.interpolate({ inputRange: [0, 0.2, t0, t0 + 0.38], outputRange: [0, sx, sx, tx - cx], extrapolate: 'clamp' }) },
                { translateY: v.interpolate({ inputRange: [0, 0.2, t0, t0 + 0.38], outputRange: [0, sy, sy - 8, ty - cy], extrapolate: 'clamp' }) },
                { scale: v.interpolate({ inputRange: [0, 0.2, t0, t0 + 0.38], outputRange: [0.2, 1.1, 1, 0.6], extrapolate: 'clamp' }) },
              ],
            }}
          >
            <Icon name="crystal" size={30} />
          </Animated.View>
        );
      })}
      <Animated.View
        style={[
          styles.word,
          { top: cy + A / 2 - 4 },
          {
            opacity: v.interpolate({ inputRange: [0, 0.05, 0.6, 0.78], outputRange: [0, 1, 1, 0], extrapolate: 'clamp' }),
            transform: [{ scale: v.interpolate({ inputRange: [0, 0.14, 0.22, 0.6, 0.78], outputRange: [0.3, 1.2, 1, 1, 1.25], extrapolate: 'clamp' }) }],
          },
        ]}
      >
        <Title3D text={e.combo >= 3 ? `كومبو ×${e.combo}` : CHEERS[e.id % CHEERS.length]} size={34} color="#FFE66B" edge="#FF8A00" outline="#5A1A00" />
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  flash: { borderWidth: 14, borderColor: '#FF3B5C' },
  word: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
});
