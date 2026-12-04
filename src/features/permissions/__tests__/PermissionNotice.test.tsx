import { fireEvent, screen } from '@testing-library/react-native';
import { AlarmCore } from '@/modules/alarm-core';
import { renderWithProviders } from '@/src/test/render';
import { PermissionNotice } from '../PermissionNotice';

describe('PermissionNotice', () => {
  it('explains the first missing permission and links to its setting', async () => {
    await renderWithProviders(<PermissionNotice missing={['fullScreen', 'overlay']} />);
    expect(
      screen.getByLabelText(
        "Full-screen alarms are off, so I can't open over the lock screen. Fix it",
      ),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Open the setting to fix this' }));
    expect(AlarmCore.openPermissionSettings).toHaveBeenCalledWith('fullScreen');
  });

  it('renders nothing when nothing is missing', async () => {
    await renderWithProviders(<PermissionNotice missing={[]} />);
    expect(screen.queryByRole('button')).not.toBeOnTheScreen();
  });
});
