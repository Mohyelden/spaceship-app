import { BalooBhaijaan2_500Medium } from '@expo-google-fonts/baloo-bhaijaan-2/500Medium';
import { BalooBhaijaan2_700Bold } from '@expo-google-fonts/baloo-bhaijaan-2/700Bold';
import { BalooBhaijaan2_800ExtraBold } from '@expo-google-fonts/baloo-bhaijaan-2/800ExtraBold';
import { useFonts } from 'expo-font';
import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { I18nManager, Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Doors } from '@/src/fx/Doors';
import { FxLayer } from '@/src/fx/FxLayer';
import { setMusicMuted, setTrack } from '@/src/sound/music';
import { useGameStore } from '@/src/store/gameStore';
import { colors } from '@/src/theme/colors';

export { ErrorBoundary } from 'expo-router';

SplashScreen.preventAutoHideAsync().catch(() => {});

// Layouts are written explicitly for Arabic (row-reverse / textAlign right) and the
// math boards must stay left-to-right, so we never let the OS mirror the UI.
try {
  I18nManager.allowRTL(false);
  I18nManager.forceRTL(false);
} catch {
  // not supported on web
}

// Web only: let every text pick its direction from its first letter (Arabic → RTL),
// exactly like Android/iOS do natively. Fixes mixed "عربي + 100 XP" ordering.
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.textContent = 'div[dir="auto"], div { unicode-bidi: plaintext; } input { unicode-bidi: plaintext; }';
  document.head.appendChild(style);
}

export default function RootLayout() {
  const hydrate = useGameStore((s) => s.hydrate);
  const hydrated = useGameStore((s) => s.hydrated);
  const [fontsLoaded, fontError] = useFonts({ BalooBhaijaan2_500Medium, BalooBhaijaan2_700Bold, BalooBhaijaan2_800ExtraBold });

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const path = usePathname();
  const musicOff = useGameStore((s) => !!s.save.musicOff);
  useEffect(() => setMusicMuted(musicOff), [musicOff]);
  useEffect(() => {
    // silence while a video is talking
    const talking = path === '/' || path.includes('video');
    setTrack(talking ? null : /cabin|check|phase|gate|fly/.test(path) ? 'battle' : 'menu');
  }, [path]);

  const ready = hydrated && (fontsLoaded || !!fontError);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return <View style={{ flex: 1, backgroundColor: colors.sky0 }} />;

  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.sky0 }}>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.sky0 },
            animation: 'fade',
            gestureEnabled: false,
          }}
        />
        {path === '/' ? null : <Doors key={path} />}
        <FxLayer />
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}
