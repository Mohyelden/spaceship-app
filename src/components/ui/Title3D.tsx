import { StyleSheet, View } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { fonts } from '@/src/theme/typography';

/** Chunky extruded game lettering (layers of the same text stacked downwards) */
export function Title3D({ text, size = 40, color = '#FFFFFF', edge = '#6A2BE8', outline = '#2A0F73' }: { text: string; size?: number; color?: string; edge?: string; outline?: string }) {
  const depth = Math.max(3, Math.round(size / 11));
  const base = { fontFamily: fonts.black, fontSize: size, lineHeight: size * 1.42, textAlign: 'center' as const };
  const o = Math.max(1.5, size / 22);
  const ring = [[-o, 0], [o, 0], [0, -o], [0, o], [-o, -o], [o, -o], [-o, o], [o, o]];
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={text} style={{ paddingBottom: depth }}>
      {ring.map(([x, y], i) => (
        <Text key={`o${i}`} aria-hidden style={[base, styles.layer, { color: outline, transform: [{ translateX: x }, { translateY: y + depth }] }]}>{text}</Text>
      ))}
      {ring.slice(0, 5).map(([x, y], i) => (
        <Text key={`p${i}`} aria-hidden style={[base, styles.layer, { color: outline, transform: [{ translateX: x }, { translateY: y }] }]}>{text}</Text>
      ))}
      {Array.from({ length: depth }, (_, i) => (
        <Text key={i} aria-hidden style={[base, styles.layer, { color: edge, transform: [{ translateY: depth - i }] }]}>{text}</Text>
      ))}
      <Text style={[base, { color }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({ layer: { position: 'absolute', left: 0, right: 0, top: 0 } });
