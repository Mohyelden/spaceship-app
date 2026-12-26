import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Real room for the game: the window without the phone's status bar and navigation buttons. */
export function useRoom() {
  const { width, height } = useWindowDimensions();
  const i = useSafeAreaInsets();
  const room = height - i.top - i.bottom;
  return { width, height: room, short: room < 720, mid: room < 800 };
}
