import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '@/src/test/render';
import { Sentence } from '../Sentence';
import { parseSentence } from '@/src/shared/i18n';

describe('Sentence', () => {
  const segments = parseSentence('Ring at [[time]] [[days]], no snooze.');

  async function setup() {
    const onTime = jest.fn();
    const onDays = jest.fn();
    await renderWithProviders(
      <Sentence
        segments={segments}
        slots={{
          time: { text: '07:00', a11yLabel: 'Change alarm time, now 07:00', onPress: onTime },
          days: {
            text: 'on weekdays',
            a11yLabel: 'Change repeat days, now on weekdays',
            onPress: onDays,
          },
        }}
      />,
    );
    return { onTime, onDays };
  }

  it('renders slots as buttons that name the action and the current value', async () => {
    const { onTime, onDays } = await setup();
    await fireEvent.press(screen.getByRole('button', { name: 'Change alarm time, now 07:00' }));
    await fireEvent.press(
      screen.getByRole('button', { name: 'Change repeat days, now on weekdays' }),
    );
    expect(onTime).toHaveBeenCalledTimes(1);
    expect(onDays).toHaveBeenCalledTimes(1);
  });

  it('shows plain text without making it pressable', async () => {
    await setup();
    expect(screen.getByText('07:00')).toBeOnTheScreen();
    expect(screen.getAllByRole('button')).toHaveLength(2);
    // Words are hidden from screen readers, which read the whole sentence label instead.
    expect(screen.getByText('snooze.', { includeHiddenElements: true })).toBeOnTheScreen();
  });

  it('reads the whole sentence as one string for screen readers', async () => {
    await setup();
    expect(screen.getByLabelText('Ring at 07:00 on weekdays, no snooze.')).toBeOnTheScreen();
  });
});
