import { AppState, type AppStateStatus } from 'react-native';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { AlarmCore } from '@/modules/alarm-core';
import { fakeAlarmCore } from '@/src/test/fakeAlarmCore';
import { missingPermissions, usePermissions } from '../usePermissions';

describe('missingPermissions', () => {
  it('lists missing keys in priority order', () => {
    expect(
      missingPermissions({
        notifications: { granted: true },
        exactAlarms: { granted: false },
        fullScreen: { granted: true },
        overlay: { granted: false },
      }),
    ).toEqual(['exactAlarms', 'overlay']);
  });

  it('is empty when everything is granted or status is unknown', () => {
    expect(missingPermissions(null)).toEqual([]);
  });
});

describe('usePermissions', () => {
  let listener: ((state: AppStateStatus) => void) | null = null;

  beforeEach(() => {
    fakeAlarmCore.reset();
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, handler) => {
      listener = handler as (state: AppStateStatus) => void;
      return { remove: () => (listener = null) } as ReturnType<typeof AppState.addEventListener>;
    });
  });

  afterEach(() => jest.restoreAllMocks());

  it('refreshes on mount', async () => {
    fakeAlarmCore.setPermissions({ notifications: { granted: false } });
    const { result } = await renderHook(() => usePermissions());
    await waitFor(() => expect(result.current.missing).toEqual(['notifications']));
  });

  it('re-checks when the app returns to the foreground (FR-026)', async () => {
    fakeAlarmCore.setPermissions({ overlay: { granted: false } });
    const { result } = await renderHook(() => usePermissions());
    await waitFor(() => expect(result.current.missing).toEqual(['overlay']));

    // The user grants it in system settings and comes back.
    fakeAlarmCore.setPermissions({ overlay: { granted: true } });
    await act(async () => listener?.('active'));
    await waitFor(() => expect(result.current.missing).toEqual([]));
    expect(AlarmCore.getPermissions).toHaveBeenCalledTimes(2);
  });
});
