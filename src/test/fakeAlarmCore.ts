import type * as FakeModule from '@/modules/alarm-core/__mocks__';

/** Controls of the alarm-core fake that jest.setup.ts installs for every test. */
export const fakeAlarmCore = (jest.requireMock('@/modules/alarm-core') as typeof FakeModule).__fake;
