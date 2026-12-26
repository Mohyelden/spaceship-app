import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';

/** Space-gate doors that slide open on every new place. Mounted again (key) for each one. */
export function Doors() {
  const { width } = useWindowDimensions();
  const v = useState(() => new Animated.Value(0))[0];
  const [on, setOn] = useState(true);
  useEffect(() => {
    const a = Animated.timing(v, { toValue: 1, duration: 520, delay: 130, easing: Easing.inOut(Easing.cubic), useNativeDriver: true });
    a.start(({ finished }) => finished && setOn(false));
    return () => a.stop();
  }, [v]);
  if (!on) return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {[-1, 1].map((s) => (
        <Animated.View key={s} style={[styles.door, s < 0 ? { left: 0 } : { right: 0 }, { transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, s * (width / 2 + 30)] }) }] }]}>
          <Image source={s < 0 ? require('../../assets/art/gate-left.webp') : require('../../assets/art/gate-right.webp')} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={s < 0 ? 'right' : 'left'} />
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ door: { position: 'absolute', top: 0, bottom: 0, width: '50.4%', backgroundColor: '#3A4390', overflow: 'hidden' } });
