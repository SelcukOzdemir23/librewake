import '@testing-library/react-native/matchers';
// The native alarm core is replaced by a typed in-memory fake in every test.
jest.mock('@/modules/alarm-core');

// Deterministic device locale for tests: English, 24-hour clock.
jest.mock('expo-localization', () => ({
  getLocales: () => [{ languageCode: 'en', languageTag: 'en-US' }],
  getCalendars: () => [{ uses24hourClock: true }],
}));
