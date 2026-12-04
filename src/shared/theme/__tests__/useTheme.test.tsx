import { useEffect } from 'react';
import * as RN from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { ThemeProvider, useTheme } from '../useTheme';
import { palettes } from '../tokens';

let mounts = 0;

function Probe() {
  const { scheme, colors } = useTheme();
  useEffect(() => {
    mounts += 1;
  }, []);
  return (
    <RN.Text testID="probe">
      {scheme}:{colors.bg}
    </RN.Text>
  );
}

describe('ThemeProvider (FR-028)', () => {
  afterEach(() => jest.restoreAllMocks());

  it('follows the system scheme without remounting screens', async () => {
    const scheme = jest.spyOn(RN, 'useColorScheme').mockReturnValue('light');
    mounts = 0;
    const view = await render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('probe')).toHaveTextContent(`light:${palettes.light.bg}`);

    scheme.mockReturnValue('dark');
    await view.rerender(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('probe')).toHaveTextContent(`dark:${palettes.dark.bg}`);
    expect(mounts).toBe(1);
  });

  it('defaults to light when the system gives no preference', async () => {
    jest.spyOn(RN, 'useColorScheme').mockReturnValue('unspecified');
    await render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('probe')).toHaveTextContent(`light:${palettes.light.bg}`);
  });
});
