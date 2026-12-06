import { fireEvent, screen, within } from '@testing-library/react-native';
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

  it('keeps a suffix glued to its slot so it cannot wrap away (T036)', async () => {
    await renderWithProviders(
      <Sentence
        segments={parseSentence("Yarın [[time]]'de kalkıyorsun.")}
        slots={{ time: { text: '12:12', a11yLabel: 'time', onPress: jest.fn() } }}
      />,
    );
    const slot = screen.getByRole('button', { name: 'time' });
    const glued = slot.parent;
    if (!glued) throw new Error('slot has no container');
    // The slot's own row container also holds the suffix: they cannot wrap apart.
    expect(within(glued).getByText("'de ", { includeHiddenElements: true })).toBeOnTheScreen();
    expect(glued).toHaveStyle({ flexDirection: 'row' });
    // Rendered once, not repeated in the following text.
    expect(screen.queryAllByText("'de ", { includeHiddenElements: true })).toHaveLength(1);
  });

  it('reads the whole sentence as one string for screen readers', async () => {
    await setup();
    expect(screen.getByLabelText('Ring at 07:00 on weekdays, no snooze.')).toBeOnTheScreen();
  });

  it('starts a new line at "\\n" and reads as one sentence (design pass)', async () => {
    await renderWithProviders(
      <Sentence
        testID="s"
        segments={parseSentence('Ring at [[time]],\nsound: [[sound]].')}
        slots={{
          time: { text: '07:00', a11yLabel: 'time', onPress: () => undefined },
          sound: { text: 'Chime', a11yLabel: 'sound', onPress: () => undefined },
        }}
      />,
    );
    expect(screen.getByLabelText('Ring at 07:00, sound: Chime.')).toBeOnTheScreen();
    expect(screen.getAllByTestId('line-break')).toHaveLength(1);
  });
});
