import { useEffect } from 'react';
import { AppState } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider, useTheme } from '@/src/shared/theme/useTheme';
import { I18nProvider } from '@/src/shared/i18n';
import { ErrorBoundary } from '@/src/shared/components/ErrorBoundary';
import { useAlarmStore } from '@/src/features/alarm/store';

SplashScreen.preventAutoHideAsync().catch(() => {
  // Already hidden (e.g. fast refresh); nothing to do.
});

/** Loads alarms on start and on every return to the foreground; follows native changes. */
function useAlarmSync() {
  useEffect(() => {
    const { load, subscribe } = useAlarmStore.getState();
    const refresh = () => {
      load().catch(() => {
        // Screens show the last known list; the next foreground retries.
      });
    };
    refresh();
    const unsubscribe = subscribe();
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      unsubscribe();
      appState.remove();
    };
  }, []);
}

function AppStack() {
  const { colors, scheme } = useTheme();
  useAlarmSync();
  useEffect(() => {
    // Fonts are embedded at build time, so there is nothing to wait for.
    SplashScreen.hideAsync().catch(() => undefined);
  }, []);
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'fade',
          contentStyle: { backgroundColor: colors.bg },
        }}
      />
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <I18nProvider>
          <ErrorBoundary>
            <AppStack />
          </ErrorBoundary>
        </I18nProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
