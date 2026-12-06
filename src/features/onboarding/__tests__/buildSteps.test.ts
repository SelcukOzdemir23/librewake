import type { OnboardingProgress, ReadinessFacts } from '@/modules/alarm-core';
import { buildSteps, isStepSatisfied } from '../buildSteps';

const facts = (): ReadinessFacts => ({
  notifications: { applies: true, granted: false },
  activity: { applies: false, granted: true },
  emergencyPin: { applies: false, granted: true },
  exactAlarms: { applies: false, granted: false },
  fullScreen: { applies: true, granted: true },
  battery: { applies: true, granted: false },
  overlay: { applies: true, granted: false },
  autostart: { applies: true, family: 'xiaomi', state: 'unknown' },
  lockScreen: { applies: false, granted: true },
  volume: { level: 1, max: 7 },
  test: { lastSuccessAt: null, state: 'none', at: null },
});

const progress = (steps: OnboardingProgress['steps']): OnboardingProgress => ({
  status: 'in_progress',
  steps,
  updatedAt: 1,
});

describe('buildSteps (FR-003, FR-004)', () => {
  it('first run: intro, then open items in spec order, then the test', () => {
    expect(buildSteps(facts(), null, 'first')).toEqual([
      'intro',
      'notifications',
      'battery',
      'autostart',
      'overlay',
      'volume',
      'test',
    ]);
  });

  it('skips steps that are satisfied or do not apply', () => {
    const f = facts();
    f.notifications.granted = true;
    f.battery.granted = true;
    f.overlay.granted = true;
    f.volume.level = 7;
    f.autostart = { applies: false, family: null, state: 'unknown' };
    expect(buildSteps(f, null, 'first')).toEqual(['intro', 'test']);
  });

  it('autostart is not asked again once confirmed or proven', () => {
    const f = facts();
    f.autostart.state = 'confirmed';
    expect(buildSteps(f, null, 'first')).not.toContain('autostart');
    f.autostart.state = 'failed';
    expect(buildSteps(f, null, 'first')).toContain('autostart');
  });

  it('resuming a first run leaves out steps already done or skipped (FR-006)', () => {
    const p = progress({ intro: 'done', notifications: 'skipped', battery: 'done' });
    // Battery is still not granted, but the user already went through that step.
    expect(buildSteps(facts(), p, 'first')).toEqual(['autostart', 'overlay', 'volume', 'test']);
  });

  it('reopening shows every item that is still open, without the intro (US5)', () => {
    const p = progress({ intro: 'done', notifications: 'skipped', battery: 'done' });
    const f = facts();
    f.test.lastSuccessAt = 5;
    expect(buildSteps(f, p, 'reopen')).toEqual([
      'notifications',
      'battery',
      'autostart',
      'overlay',
      'volume',
      'test',
    ]);
  });

  it('reopen always ends with the test step, alone when everything is fine (T034)', () => {
    const f = facts();
    f.notifications.granted = true;
    f.battery.granted = true;
    f.overlay.granted = true;
    f.volume.level = 7;
    f.autostart.state = 'ok';
    f.test.lastSuccessAt = 5;
    expect(buildSteps(f, null, 'reopen')).toEqual(['test']);
  });

  it('MIUI lock-screen step sits after autostart and only where readable (T033)', () => {
    const f = facts();
    f.lockScreen = { applies: true, granted: false };
    const steps = buildSteps(f, null, 'first');
    expect(steps.indexOf('lockScreen')).toBe(steps.indexOf('autostart') + 1);
    f.lockScreen = { applies: false, granted: false };
    expect(buildSteps(f, null, 'first')).not.toContain('lockScreen');
  });

  it('isStepSatisfied tracks a grant made in system settings', () => {
    const f = facts();
    expect(isStepSatisfied('battery', f)).toBe(false);
    f.battery.granted = true;
    expect(isStepSatisfied('battery', f)).toBe(true);
    expect(isStepSatisfied('intro', f)).toBe(false);
  });
});
