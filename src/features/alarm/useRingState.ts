import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { AlarmCore, type RingState } from '@/modules/alarm-core';

/** Live ring/snooze state from the native core; refreshed on foreground and on events. */
export function useRingState(): RingState | null {
  const [ring, setRing] = useState<RingState | null>(null);
  useEffect(() => {
    let active = true;
    const refresh = () => {
      AlarmCore.getRingState()
        .then((state) => {
          if (active) setRing(state);
        })
        .catch(() => {
          // Keep the last known state; the next event or foreground refreshes it.
        });
    };
    refresh();
    const sub = AlarmCore.addRingStateListener(setRing);
    const appState = AppState.addEventListener('change', (s) => {
      if (s === 'active') refresh();
    });
    return () => {
      active = false;
      sub.remove();
      appState.remove();
    };
  }, []);
  return ring;
}

/** Current time that ticks every `intervalMs` (FR-021: at least every minute). */
export function useNow(intervalMs = 30_000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
