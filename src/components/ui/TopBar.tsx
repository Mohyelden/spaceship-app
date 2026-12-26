import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { colors } from '@/src/theme/colors';
import { fonts } from '@/src/theme/typography';
import { IconButton } from './Button';
import { plain, type IconName } from './Icon';

/** RTL top bar: back on the right, title in the middle, extra action on the left */
export function TopBar({
  title,
  subtitle,
  onBack,
  backIcon = 'back',
  backLabel = 'رجوع',
  left,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  backIcon?: IconName;
  backLabel?: string;
  left?: ReactNode;
}) {
  return (
    <View style={styles.bar}>
      <View style={styles.side}>{onBack ? <IconButton icon={backIcon} label={backLabel} onPress={onBack} size={48} /> : null}</View>
      <View style={styles.mid}>
        <Text style={[styles.title, title.length > 17 && { fontSize: 18 }]} numberOfLines={1}>
          {plain(title)}
        </Text>
        {subtitle ? (
          <Text style={styles.sub} numberOfLines={1}>
            {plain(subtitle)}
          </Text>
        ) : null}
      </View>
      <View style={[styles.side, styles.sideLeft]}>{left}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row-reverse', alignItems: 'center', minHeight: 56, gap: 8, marginBottom: 6 },
  side: { minWidth: 52, alignItems: 'flex-end' },
  sideLeft: { alignItems: 'flex-start' },
  mid: { flex: 1, alignItems: 'center' },
  title: { fontFamily: fonts.black, color: colors.white, fontSize: 23, lineHeight: 32, textShadowColor: '#2A0F73', textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 2 },
  sub: { fontFamily: fonts.bold, color: '#BFD4FF', fontSize: 14, lineHeight: 20 },
});
