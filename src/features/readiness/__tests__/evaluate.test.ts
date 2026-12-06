import type { ReadinessFacts } from '@/modules/alarm-core';
import { evaluateReadiness } from '../evaluate';

const fine = (): ReadinessFacts => ({
  notifications: { applies: true, granted: true },
  activity: { applies: false, granted: true },
  emergencyPin: { applies: false, granted: true },
  exactAlarms: { applies: false, granted: false },
  fullScreen: { applies: false, granted: false },
  battery: { applies: true, granted: true },
  overlay: { applies: true, granted: true },
  autostart: { applies: false, family: null, state: 'unknown' },
  lockScreen: { applies: false, granted: true },
  volume: { level: 7, max: 7 },
  test: { lastSuccessAt: 1000, state: 'succeeded', at: null },
});

describe('evaluateReadiness (priority from data-model.md)', () => {
  it('ready, with the last test time, when everything is fine', () => {
    expect(evaluateReadiness(fine())).toEqual({ kind: 'ready', lastTestAt: 1000 });
  });

  it('suggests a test when everything is fine but no test ever succeeded', () => {
    const f = fine();
    f.test = { lastSuccessAt: null, state: 'none', at: null };
    expect(evaluateReadiness(f)).toEqual({ kind: 'suggestTest' });
  });

  it('items that do not apply never show, even if not granted', () => {
    const f = fine();
    f.exactAlarms = { applies: false, granted: false };
    expect(evaluateReadiness(f)?.kind).toBe('ready');
  });

  it('shows only the highest-priority open item', () => {
    const f = fine();
    f.overlay.granted = false;
    f.battery.granted = false;
    f.notifications.granted = false;
    expect(evaluateReadiness(f)).toMatchObject({ kind: 'open', key: 'notifications' });
    f.notifications.granted = true;
    expect(evaluateReadiness(f)).toMatchObject({ kind: 'open', key: 'battery' });
    f.battery.granted = true;
    expect(evaluateReadiness(f)).toMatchObject({ kind: 'open', key: 'overlay' });
  });

  it('autostart: unknown and failed are open, ok and confirmed are not', () => {
    const f = fine();
    f.autostart = { applies: true, family: 'xiaomi', state: 'unknown' };
    expect(evaluateReadiness(f)).toEqual({
      kind: 'open',
      key: 'autostart',
      autostart: 'unknown',
      family: 'xiaomi',
    });
    f.autostart.state = 'failed';
    expect(evaluateReadiness(f)).toMatchObject({ key: 'autostart', autostart: 'failed' });
    f.autostart.state = 'confirmed';
    expect(evaluateReadiness(f)?.kind).toBe('ready');
    f.autostart.state = 'ok';
    expect(evaluateReadiness(f)?.kind).toBe('ready');
  });

  it('autostart outranks overlay and volume', () => {
    const f = fine();
    f.overlay.granted = false;
    f.volume.level = 0;
    f.autostart = { applies: true, family: 'xiaomi', state: 'failed' };
    expect(evaluateReadiness(f)).toMatchObject({ key: 'autostart' });
  });

  it('volume below 30% of max is open, with the percentage (FR-019)', () => {
    const f = fine();
    f.volume = { level: 2, max: 7 }; // 28%
    expect(evaluateReadiness(f)).toEqual({ kind: 'open', key: 'volume', percent: 29 });
    f.volume = { level: 3, max: 7 }; // 43%
    expect(evaluateReadiness(f)?.kind).toBe('ready');
    f.volume = { level: 0, max: 7 };
    expect(evaluateReadiness(f)).toMatchObject({ key: 'volume', percent: 0 });
  });

  it('MIUI lock screen: open when readable and off, after autostart (T033)', () => {
    const f = fine();
    f.lockScreen = { applies: true, granted: false };
    f.overlay.granted = false;
    expect(evaluateReadiness(f)).toMatchObject({ kind: 'open', key: 'lockScreen' });
    f.lockScreen.applies = false;
    expect(evaluateReadiness(f)).toMatchObject({ kind: 'open', key: 'overlay' });
  });

  it('emergency PIN: open only with a mission alarm, after activity (005 FR-005)', () => {
    const f = fine();
    f.emergencyPin.granted = false;
    expect(evaluateReadiness(f)).toEqual({ kind: 'ready', lastTestAt: 1000 });
    f.emergencyPin.applies = true;
    f.battery.granted = false;
    expect(evaluateReadiness(f)).toMatchObject({ kind: 'open', key: 'emergencyPin' });
    f.activity = { applies: true, granted: false };
    expect(evaluateReadiness(f)).toMatchObject({ kind: 'open', key: 'activity' });
  });

  it('activity permission: open only with a Step alarm, right after notifications (003 FR-018)', () => {
    const f = fine();
    f.activity.granted = false;
    expect(evaluateReadiness(f)).toEqual({ kind: 'ready', lastTestAt: 1000 });
    f.activity.applies = true;
    f.battery.granted = false;
    expect(evaluateReadiness(f)).toMatchObject({ kind: 'open', key: 'activity' });
    f.notifications.granted = false;
    expect(evaluateReadiness(f)).toMatchObject({ kind: 'open', key: 'notifications' });
  });

  it('a pending test is reported instead of a test suggestion (T035)', () => {
    const f = fine();
    f.test = { lastSuccessAt: null, state: 'pending', at: 99 };
    expect(evaluateReadiness(f)).toEqual({ kind: 'testPending', at: 99 });
  });

  it('unknown facts mean no claim at all (FR-020)', () => {
    expect(evaluateReadiness(null)).toBeNull();
  });
});
