jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(() => Promise.resolve(null)),
  setItem: jest.fn(() => Promise.resolve()),
  removeItem: jest.fn(() => Promise.resolve()),
  clear: jest.fn(() => Promise.resolve()),
}));

jest.mock('react-native-alarmageddon', () => ({}));

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
}));

import { getNextAlarmTime } from '../hooks/useAlarmScheduler';

describe('getNextAlarmTime', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2024, 5, 15, 10, 0, 0));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('returns today if time is in the future', () => {
    const result = getNextAlarmTime(14, 30, []);
    expect(result.getHours()).toBe(14);
    expect(result.getMinutes()).toBe(30);
    expect(result.getDate()).toBe(15);
  });

  it('returns tomorrow if time has passed (no repeat)', () => {
    const result = getNextAlarmTime(8, 0, []);
    expect(result.getHours()).toBe(8);
    expect(result.getMinutes()).toBe(0);
    expect(result.getDate()).toBe(16);
  });

  it('returns next valid day for repeat days', () => {
    const result = getNextAlarmTime(7, 0, [0]);
    expect(result.getDate()).toBe(17);
  });

  it('returns today if repeat matches and time is future', () => {
    const result = getNextAlarmTime(14, 0, [0, 2, 4, 5]);
    expect(result.getDate()).toBe(15);
    expect(result.getHours()).toBe(14);
  });

  it('returns next week if repeat matches but time passed', () => {
    const result = getNextAlarmTime(8, 0, [5]);
    expect(result.getDate()).toBe(22);
  });

  it('correctly maps JS Sunday (0) to our Sunday (6)', () => {
    jest.setSystemTime(new Date(2024, 5, 16, 10, 0, 0));
    const result = getNextAlarmTime(14, 0, [6]);
    expect(result.getDate()).toBe(16);
  });
});
