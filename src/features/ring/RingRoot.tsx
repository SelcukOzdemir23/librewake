import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '@/src/shared/theme/useTheme';
import { I18nProvider } from '@/src/shared/i18n';
import { ErrorBoundary } from '@/src/shared/components/ErrorBoundary';
import { RingScreen } from './RingScreen';

/** Root of the "LibreWakeRing" component mounted by the native RingActivity. */
export default function RingRoot() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <I18nProvider>
          <ErrorBoundary>
            <RingScreen />
          </ErrorBoundary>
        </I18nProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
