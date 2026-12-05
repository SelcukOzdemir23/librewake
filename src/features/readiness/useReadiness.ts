import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { AlarmCore, type ReadinessFacts } from '@/modules/alarm-core';

/**
 * Readiness facts, refreshed on mount, on every return to the foreground, and when the
 * native side reports a change (FR-017). A failed check yields null (FR-020).
 */
export function useReadiness() {
  const [facts, setFacts] = useState<ReadinessFacts | null>(null);

  const refresh = useCallback(async () => {
    try {
      setFacts(await AlarmCore.getReadiness());
    } catch {
      setFacts(null);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const appState = AppState.addEventListener('change', (s) => {
      if (s === 'active') void refresh();
    });
    const sub = AlarmCore.addReadinessListener(() => void refresh());
    return () => {
      appState.remove();
      sub.remove();
    };
  }, [refresh]);

  return { facts, refresh };
}
