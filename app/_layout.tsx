import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Font from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
const SpaceGroteskFont = require('../assets/fonts/SpaceGrotesk-Variable.ttf');
const ManropeFont = require('../assets/fonts/Manrope-Variable.ttf');
import { colors } from '@/src/shared/theme/tokens';
import ErrorBoundary from '@/src/shared/components/ErrorBoundary';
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
          'Space Grotesk': SpaceGroteskFont,
          'Manrope': ManropeFont,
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
    <ErrorBoundary>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'fade',
          contentStyle: { backgroundColor: colors.ink },
        }}
      />
    </ErrorBoundary>
  );
}
