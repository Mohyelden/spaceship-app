import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

const run = (fn: () => Promise<void>) => {
  if (Platform.OS !== 'web') fn().catch(() => {});
};
export const buzz = {
  tap: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  good: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  bad: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
};
