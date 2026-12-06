import { View } from 'react-native';
import { screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { ThemeProvider } from '@/src/shared/theme/useTheme';
import { I18nProvider } from '@/src/shared/i18n';
import TabsLayout from '@/app/(tabs)/_layout';

/**
 * Regression (design pass 2026-12-06): the tab layout must find its screens. Wrapping
 * TabList in another view left the app on the splash screen.
 */
function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <I18nProvider>{children}</I18nProvider>
    </ThemeProvider>
  );
}

const Stub = (name: string) => () => <View testID={`screen-${name}`} />;

it('the tab layout renders its first screen and the three tabs', async () => {
  await renderRouter(
    {
      _layout: () => (
        <Providers>
          <TabsLayout />
        </Providers>
      ),
      index: Stub('alarms'),
      history: Stub('history'),
      settings: Stub('settings'),
    },
    { initialUrl: '/' },
  );
  expect(await screen.findByTestId('screen-alarms')).toBeOnTheScreen();
  for (const name of ['Alarms', 'History', 'Settings']) {
    expect(screen.getByRole('tab', { name })).toBeOnTheScreen();
  }
});
