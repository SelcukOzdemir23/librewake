import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { Stack, router, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider, useTheme } from '@/src/shared/theme/useTheme';
import { I18nProvider } from '@/src/shared/i18n';
import { ErrorBoundary } from '@/src/shared/components/ErrorBoundary';
import { useAlarmStore } from '@/src/features/alarm/store';
import { AlarmCore } from '@/modules/alarm-core';
import { needsOnboarding } from '@/src/features/onboarding/useOnboarding';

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

/**
 * First launch goes to onboarding until it is completed or skipped (002 FR-001, FR-007).
 * It never blocks: a skipped onboarding leaves home fully usable (FR-005).
 */
function useOnboardingRedirect() {
  const segments = useSegments();
  const checked = useRef(false);
  useEffect(() => {
    if (checked.current) return;
    checked.current = true;
    AlarmCore.getOnboarding()
      .then((progress) => {
        if (needsOnboarding(progress) && segments[0] !== 'onboarding')
          router.replace('/onboarding');
      })
      .catch(() => {
        // Unknown progress: stay on home rather than trap the user.
      });
  }, [segments]);
}

function AppStack() {
  const { colors, scheme } = useTheme();
  useAlarmSync();
  useOnboardingRedirect();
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
