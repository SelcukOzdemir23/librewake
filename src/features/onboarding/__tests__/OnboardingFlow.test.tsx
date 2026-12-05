import { fireEvent, screen } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AlarmCore } from '@/modules/alarm-core';
import { fakeAlarmCore } from '@/src/test/fakeAlarmCore';
import { renderWithProviders } from '@/src/test/render';
import Onboarding from '@/app/onboarding';

jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), back: jest.fn(), push: jest.fn(), canGoBack: jest.fn(() => false) },
  useLocalSearchParams: jest.fn(() => ({})),
}));

const lastSaved = () => {
  const calls = (AlarmCore.saveOnboarding as jest.Mock).mock.calls;
  return calls[calls.length - 1]?.[0];
};

beforeEach(() => {
  fakeAlarmCore.reset();
  jest.clearAllMocks();
  (useLocalSearchParams as jest.Mock).mockReturnValue({});
  // Default: notifications missing, everything else fine, never tested.
  fakeAlarmCore.setReadiness((f) => {
    f.notifications.granted = false;
  });
});

describe('Onboarding, first run (US1)', () => {
  it('opens with the introduction and counts only the steps that apply', async () => {
    await renderWithProviders(<Onboarding />);
    expect(await screen.findByText('Welcome to LibreWake.')).toBeOnTheScreen();
    // intro, notifications, test
    expect(screen.getByTestId('step-progress')).toHaveTextContent('Step 1 of 3');
  });

  it('walks intro → permission → test, skipping, and completes (FR-005)', async () => {
    await renderWithProviders(<Onboarding />);
    await fireEvent.press(await screen.findByTestId('intro-start'));
    expect(screen.getByText('Notifications, for the alarm screen')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('step-skip'));
    expect(await screen.findByText('One last thing: try it.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('test-later'));
    expect(lastSaved()).toMatchObject({
      status: 'completed',
      steps: { intro: 'done', notifications: 'skipped', test: 'skipped' },
    });
    expect(router.replace).toHaveBeenCalledWith('/');
  });

  it('can be skipped entirely from any step', async () => {
    await renderWithProviders(<Onboarding />);
    await screen.findByText('Welcome to LibreWake.');
    await fireEvent.press(screen.getByTestId('skip-all'));
    expect(lastSaved()).toMatchObject({ status: 'skipped' });
    expect(router.replace).toHaveBeenCalledWith('/');
  });

  it('steps that are already granted never appear (FR-004)', async () => {
    fakeAlarmCore.setReadiness((f) => {
      f.notifications.granted = true;
    });
    await renderWithProviders(<Onboarding />);
    await screen.findByText('Welcome to LibreWake.');
    expect(screen.getByTestId('step-progress')).toHaveTextContent('Step 1 of 2');
  });

  it('resumes at the first open step after a restart (FR-006)', async () => {
    fakeAlarmCore.setOnboarding({ status: 'in_progress', steps: { intro: 'done' }, updatedAt: 1 });
    await renderWithProviders(<Onboarding />);
    expect(await screen.findByText('Notifications, for the alarm screen')).toBeOnTheScreen();
  });

  it('the waiting test screen counts down (T035)', async () => {
    fakeAlarmCore.setOnboarding({
      status: 'in_progress',
      steps: { intro: 'done', notifications: 'skipped' },
      updatedAt: 1,
    });
    await renderWithProviders(<Onboarding />);
    await fireEvent.press(await screen.findByTestId('test-start'));
    expect(await screen.findByText(/Rings in \d+ s\. Lock the phone and wait\./)).toBeOnTheScreen();
  });

  it('starts a test alarm from the last step (FR-012)', async () => {
    fakeAlarmCore.setOnboarding({
      status: 'in_progress',
      steps: { intro: 'done', notifications: 'skipped' },
      updatedAt: 1,
    });
    await renderWithProviders(<Onboarding />);
    await fireEvent.press(await screen.findByTestId('test-start'));
    expect(AlarmCore.scheduleTest).toHaveBeenCalledTimes(1);
    expect(await screen.findByTestId('test-cancel')).toBeOnTheScreen();
  });
});

describe('Autostart step (US2)', () => {
  beforeEach(() => {
    fakeAlarmCore.setReadiness((f) => {
      f.notifications.granted = true;
      f.autostart = { applies: true, family: 'xiaomi', state: 'unknown' };
    });
    fakeAlarmCore.setOnboarding({ status: 'in_progress', steps: { intro: 'done' }, updatedAt: 1 });
  });

  it('names the maker, opens its screen, then asks and records the answer (FR-009)', async () => {
    await renderWithProviders(<Onboarding />);
    expect(await screen.findByText('Autostart on Xiaomi phones')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('step-action'));
    expect(AlarmCore.openReadinessFix).toHaveBeenCalledWith('autostart');
    expect(await screen.findByText('Did you turn Autostart on?')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('autostart-yes'));
    expect(AlarmCore.confirmAutostart).toHaveBeenCalledWith(true);
    expect(lastSaved()).toMatchObject({ steps: { autostart: 'done' } });
  });

  it('shows written directions when only the fallback page opened', async () => {
    fakeAlarmCore.setFixOpened('fallback');
    await renderWithProviders(<Onboarding />);
    await fireEvent.press(await screen.findByTestId('step-action'));
    expect(
      await screen.findByText('On the page that opens, find "Autostart" and turn it on.'),
    ).toBeOnTheScreen();
  });

  it('is absent for a manufacturer without a profile', async () => {
    fakeAlarmCore.setReadiness((f) => {
      f.autostart = { applies: false, family: null, state: 'unknown' };
    });
    await renderWithProviders(<Onboarding />);
    expect(await screen.findByText('One last thing: try it.')).toBeOnTheScreen();
    expect(screen.queryByText(/Autostart/)).not.toBeOnTheScreen();
  });
});

describe('Reopen (US5)', () => {
  it('shows only items still open, without the intro, and keeps the status', async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ mode: 'reopen' });
    fakeAlarmCore.setOnboarding({ status: 'completed', steps: { intro: 'done' }, updatedAt: 1 });
    fakeAlarmCore.setReadiness((f) => {
      f.test.lastSuccessAt = 5;
    });
    await renderWithProviders(<Onboarding />);
    expect(await screen.findByText('Notifications, for the alarm screen')).toBeOnTheScreen();
    expect(screen.getByTestId('step-progress')).toHaveTextContent('Step 1 of 2');
    await fireEvent.press(screen.getByTestId('step-skip'));
    expect(await screen.findByText('One last thing: try it.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('test-later'));
    expect(lastSaved()).toMatchObject({ status: 'completed' });
  });

  it('with nothing left to fix, says the phone is ready and offers a test (T034)', async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({ mode: 'reopen' });
    fakeAlarmCore.setOnboarding({ status: 'completed', steps: { intro: 'done' }, updatedAt: 1 });
    fakeAlarmCore.setReadiness((f) => {
      f.notifications.granted = true;
      f.test.lastSuccessAt = 5;
    });
    await renderWithProviders(<Onboarding />);
    expect(await screen.findByText('This phone is ready.')).toBeOnTheScreen();
    expect(screen.getByTestId('test-start')).toBeOnTheScreen();
  });
});
