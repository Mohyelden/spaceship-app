import { Text as NativeText, type TextProps } from 'react-native';

/** Game text: buttons and boards have fixed sizes, so the phone's "large font" setting must not stretch it. */
export function Text(props: TextProps) {
  return <NativeText allowFontScaling={false} {...props} />;
}
