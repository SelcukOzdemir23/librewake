import { fireEvent, screen } from '@testing-library/react-native';
import { AlarmCore, type ReadinessFacts } from '@/modules/alarm-core';
import { fakeAlarmCore } from '@/src/test/fakeAlarmCore';
import { renderWithProviders } from '@/src/test/render';
import { ReadinessLine } from '../ReadinessLine';

const NOW = new Date(2026, 11, 5, 12, 0);

const fine = (): ReadinessFacts => ({
  notifications: { applies: true, granted: true },
  activity: { applies: false, granted: true },
  emergencyPin: { applies: false, granted: true },
  exactAlarms: { applies: false, granted: false },
  fullScreen: { applies: false, granted: false },
  battery: { applies: true, granted: true },
  overlay: { applies: true, granted: true },
  autostart: { applies: false, family: null, state: 'unknown' },
  lockScreen: { applies: false, granted: true },
  volume: { level: 7, max: 7 },
  test: { lastSuccessAt: NOW.getTime() - 2 * 3_600_000, state: 'succeeded', at: null },
});

async function show(facts: ReadinessFacts | null) {
  const onRefresh = jest.fn();
  const onOpenSetup = jest.fn();
  await renderWithProviders(
    <ReadinessLine facts={facts} now={NOW} onRefresh={onRefresh} onOpenSetup={onOpenSetup} />,
  );
  return { onRefresh, onOpenSetup };
}

beforeEach(() => {
  fakeAlarmCore.reset();
  jest.clearAllMocks();
});

describe('ReadinessLine (US4)', () => {
  it('says ready, with when the last test was', async () => {
    await show(fine());
    expect(
      screen.getByLabelText('Ready. Your alarms will ring. Last test 2 h ago.'),
    ).toBeOnTheScreen();
  });

  it('suggests a test when none ever succeeded; the action opens setup', async () => {
    const f = fine();
    f.test = { lastSuccessAt: null, state: 'none', at: null };
    const { onOpenSetup } = await show(f);
    await fireEvent.press(screen.getByRole('button', { name: 'Test it' }));
    expect(onOpenSetup).toHaveBeenCalled();
  });

  it('names the single most important problem with one fix', async () => {
    const f = fine();
    f.battery.granted = false;
    f.overlay.granted = false;
    const { onRefresh } = await show(f);
    expect(screen.getByLabelText('Battery saving can delay your alarms. Fix it')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Open the setting to fix this' }));
    expect(AlarmCore.openReadinessFix).toHaveBeenCalledWith('battery');
    expect(onRefresh).toHaveBeenCalled();
  });

  it('autostart: failed restart wording, fix opens setup for the question', async () => {
    const f = fine();
    f.autostart = { applies: true, family: 'xiaomi', state: 'failed' };
    const { onOpenSetup } = await show(f);
    expect(
      screen.getByLabelText(
        "The last restart didn't wake LibreWake, so alarms may be lost. Fix it",
      ),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Open the setting to fix this' }));
    expect(onOpenSetup).toHaveBeenCalled();
  });

  it('autostart unknown names the maker', async () => {
    const f = fine();
    f.autostart = { applies: true, family: 'xiaomi', state: 'unknown' };
    await show(f);
    expect(
      screen.getByLabelText(
        'If Xiaomi Autostart is off, alarms can be lost after a restart. Fix it',
      ),
    ).toBeOnTheScreen();
  });

  it('volume: raises to 70% on tap, falls back to sound settings (FR-019)', async () => {
    const f = fine();
    f.volume = { level: 1, max: 7 };
    const { onRefresh } = await show(f);
    expect(
      screen.getByLabelText('Alarm volume is 14%, you may not hear it. Raise to 70%'),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Open the setting to fix this' }));
    expect(AlarmCore.raiseAlarmVolume).toHaveBeenCalled();
    expect(AlarmCore.openReadinessFix).not.toHaveBeenCalled();
    expect(onRefresh).toHaveBeenCalled();

    fakeAlarmCore.failNext('VOLUME_FAILED');
    await fireEvent.press(screen.getByRole('button', { name: 'Open the setting to fix this' }));
    expect(AlarmCore.openReadinessFix).toHaveBeenCalledWith('volume');
  });

  it('is hidden when readiness is unknown (FR-020)', async () => {
    await show(null);
    expect(screen.queryByTestId('readiness-line')).not.toBeOnTheScreen();
  });
});
