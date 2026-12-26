import { ReactNode, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MAX_WIDTH } from '@/src/theme/colors';
import { SpaceBackground, type Backdrop } from './SpaceBackground';

type Props = {
  children: ReactNode;
  /** content scrolls when the phone is too short */
  scroll?: boolean;
  scrollEnabled?: boolean;
  maxWidth?: number;
  style?: ViewStyle;
  header?: ReactNode;
  footer?: ReactNode;
  center?: boolean;
  /** y (inside the content) that must stay visible: the page scrolls just enough to show it */
  keepVisible?: number;
  /** which world is behind the screen */
  bg?: Backdrop;
};

/**
 * Every screen uses this: space background + safe areas + a centered column
 * with a max width (phones fill the width, tablets/desktop stay readable).
 */
export function Screen({
  children,
  scroll,
  scrollEnabled = true,
  maxWidth = MAX_WIDTH,
  style,
  header,
  footer,
  center,
  keepVisible,
  bg,
}: Props) {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<any>(null); // ScrollView instance (scrollToEnd)
  const [viewH, setViewH] = useState(0);
  useEffect(() => {
    if (keepVisible === undefined || !viewH) return;
    const t = setTimeout(() => scrollRef.current?.scrollTo({ y: Math.max(0, keepVisible - viewH), animated: true }), 60);
    return () => clearTimeout(t);
  }, [keepVisible, viewH]);
  const column: ViewStyle = { width: '100%', maxWidth, alignSelf: 'center' };

  return (
    <SpaceBackground kind={bg}>
      <View
        style={[
          styles.fill,
          { paddingTop: Math.max(insets.top, 10), paddingBottom: Math.max(insets.bottom, 10) },
        ]}
      >
        {header ? <View style={[column, styles.pad]}>{header}</View> : null}
        {scroll ? (
          <ScrollView
            ref={scrollRef}
            onLayout={(e) => setViewH(e.nativeEvent.layout.height)}
            style={styles.fill}
            scrollEnabled={scrollEnabled}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[
              styles.scrollContent,
              center && styles.center,
            ]}
            showsVerticalScrollIndicator={false}
          >
            <View style={[column, styles.pad, style]}>{children}</View>
          </ScrollView>
        ) : (
          <View style={[styles.fill, column, styles.pad, center && styles.center, style]}>{children}</View>
        )}
        {footer ? <View style={[column, styles.pad, styles.footer]}>{footer}</View> : null}
      </View>
    </SpaceBackground>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  pad: { paddingHorizontal: 14 },
  scrollContent: { flexGrow: 1, paddingBottom: 12 },
  center: { justifyContent: 'center' },
  footer: { paddingTop: 8 },
});
