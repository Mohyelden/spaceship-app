import { TextStyle } from 'react-native';

/** Rounded, playful Arabic face – one family for the whole game */
export const fonts = {
  regular: 'BalooBhaijaan2_500Medium',
  bold: 'BalooBhaijaan2_700Bold',
  black: 'BalooBhaijaan2_800ExtraBold',
  light: 'BalooBhaijaan2_500Medium',
};

export const text = {
  hero: { fontFamily: fonts.black, fontSize: 40, lineHeight: 58, textAlign: 'center' } satisfies TextStyle,
  title: { fontFamily: fonts.black, fontSize: 24, lineHeight: 38, textAlign: 'center' } satisfies TextStyle,
};
