import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Font from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { SpaceGrotesk_700Bold, SpaceGrotesk_600SemiBold } from '@expo-google-fonts/space-grotesk';
import { Manrope_400Regular } from '@expo-google-fonts/manrope';
import { colors } from '@/src/shared/theme/tokens';
import { useBootRescheduler } from '@/src/features/system/hooks/useBootRescheduler';
import { ensureExactAlarmPermission, showPermissionInfo, openAppSettings } from '@/src/features/system/permissions';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useBootRescheduler();

  const [fontsLoaded, setFontsLoaded] = useState(false);

  useEffect(() => {
    async function checkPermissions() {
      const granted = await ensureExactAlarmPermission();
      if (!granted) {
        showPermissionInfo(
          () => { openAppSettings(); },
          () => {},
        );
      }
    }
    checkPermissions();
  }, []);

  useEffect(() => {
    async function loadFonts() {
      try {
        await Font.loadAsync({
          'SpaceGrotesk-Bold': SpaceGrotesk_700Bold,
          'SpaceGrotesk-SemiBold': SpaceGrotesk_600SemiBold,
          'Manrope': Manrope_400Regular,
        });
        setFontsLoaded(true);
      } catch {
        // eslint-disable-next-line no-console
      console.warn('Fonts could not be loaded, using system fallback');
        setFontsLoaded(true);
      }
    }
    loadFonts();
  }, []);

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'fade',
          contentStyle: { backgroundColor: colors.ink },
        }}
      />
    </>
  );
}
