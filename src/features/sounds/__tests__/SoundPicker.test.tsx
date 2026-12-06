import { useState } from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import * as DocumentPicker from 'expo-document-picker';
import { AlarmCore, type Alarm } from '@/modules/alarm-core';
import { fakeAlarmCore } from '@/src/test/fakeAlarmCore';
import { renderWithProviders } from '@/src/test/render';
import { EditorSentence } from '@/src/features/alarm/components/EditorSentence';

jest.mock('expo-document-picker', () => ({
  getDocumentAsync: jest.fn(),
}));

const mockPick = DocumentPicker.getDocumentAsync as jest.MockedFunction<
  typeof DocumentPicker.getDocumentAsync
>;

const start: Alarm = {
  id: 'a1',
  hour: 7,
  minute: 0,
  label: '',
  repeatDays: [],
  snoozeMinutes: 5,
  enabled: true,
  createdAt: 1,
  mission: { type: 'none' },
  awakeCheckMinutes: null,
  sound: 'classic',
  vibrate: true,
};

let latest: Alarm = start;

function Harness({ initial = start }: { initial?: Alarm }) {
  const [alarm, setAlarm] = useState(initial);
  latest = alarm;
  return <EditorSentence alarm={alarm} onChange={setAlarm} />;
}

async function openSounds() {
  await fireEvent.press(screen.getByRole('button', { name: /^Change sound/ }));
}

beforeEach(() => {
  fakeAlarmCore.reset();
  latest = start;
  mockPick.mockReset();
});

describe('sound picker (006)', () => {
  it('lists six bundled sounds; a tap selects and previews (FR-002, FR-003)', async () => {
    await renderWithProviders(<Harness />);
    await openSounds();
    for (const name of ['Classic', 'Rising', 'Chime', 'Pulse', 'Bright', 'Calm']) {
      expect(
        screen.getByRole('radio', { name: `${name}. Tap to choose it and hear a preview.` }),
      ).toBeOnTheScreen();
    }
    await fireEvent.press(screen.getByTestId('sound-chime'));
    expect(latest.sound).toBe('chime');
    expect(AlarmCore.previewSound).toHaveBeenCalledWith('chime');
  });

  it('vibration can be turned off, and the sentence says so', async () => {
    await renderWithProviders(<Harness />);
    await openSounds();
    await fireEvent.press(screen.getByTestId('sound-chime'));
    await fireEvent(screen.getByTestId('sound-vibrate'), 'press');
    expect(latest.vibrate).toBe(false);
    await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
    expect(
      screen.getByRole('button', { name: 'Change sound, now Chime, no vibration' }),
    ).toBeOnTheScreen();
  });

  it('adds an own sound from the phone and selects it (FR-005)', async () => {
    mockPick.mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'content://x/1', name: 'Morning.mp3', mimeType: 'audio/mpeg', size: 1000 }],
    } as DocumentPicker.DocumentPickerResult);
    await renderWithProviders(<Harness />);
    await openSounds();
    await fireEvent.press(screen.getByTestId('sound-add'));
    expect(AlarmCore.importSound).toHaveBeenCalledWith('content://x/1', 'Morning.mp3');
    expect(latest.sound).toBe('own:own1');
    expect(await screen.findByTestId('sound-own-own1')).toBeOnTheScreen();
  });

  it('says plainly why a file was not added', async () => {
    fakeAlarmCore.setOwnSounds(
      Array.from({ length: 10 }, (_, i) => ({ id: `s${i}`, name: `Sound ${i}` })),
    );
    mockPick.mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'content://x/2', name: 'One more.mp3', mimeType: 'audio/mpeg', size: 1000 }],
    } as DocumentPicker.DocumentPickerResult);
    await renderWithProviders(<Harness />);
    await openSounds();
    await fireEvent.press(screen.getByTestId('sound-add'));
    expect(
      screen.getByText('You have 10 own sounds. Remove one to add another.'),
    ).toBeOnTheScreen();
  });

  it('removing the selected own sound switches the alarm to Classic (FR-006)', async () => {
    fakeAlarmCore.setOwnSounds([{ id: 'x1', name: 'Song' }]);
    await renderWithProviders(<Harness initial={{ ...start, sound: 'own:x1' }} />);
    expect(await screen.findByRole('button', { name: 'Change sound, now Song' })).toBeOnTheScreen();
    await openSounds();
    await fireEvent.press(screen.getByRole('button', { name: 'Remove Song' }));
    expect(AlarmCore.removeSound).toHaveBeenCalledWith('x1');
    expect(latest.sound).toBe('classic');
  });
});
