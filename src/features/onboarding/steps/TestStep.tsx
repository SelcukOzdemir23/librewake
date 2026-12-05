import { useEffect, useState } from 'react';
import { AlarmCore, AlarmCoreError, type TestAlarm } from '@/modules/alarm-core';
import { useI18n } from '@/src/shared/i18n';
import { StepLayout } from './StepLayout';

export interface TestStepProps {
  /** Alarm volume is zero: warn that the test will only vibrate (spec edge case). */
  silent: boolean;
  /** Reopened with nothing else to fix: the step reads "This phone is ready". */
  allSet?: boolean;
  onFinish: (result: 'done' | 'skipped') => void;
}

/**
 * The test alarm (FR-012..015): main action of the last step, with a quiet "Not now".
 * It rings through the real ring path; success is reported by the native side.
 */
export function TestStep({ silent, allSet = false, onFinish }: TestStepProps) {
  const { t, formatTime, timeParams } = useI18n();
  const [test, setTest] = useState<TestAlarm | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const pending = (test?.state === 'pending' || test?.state === 'ringing') && test.at != null;

  // Visible countdown while waiting, so the screen never looks stuck (002 T035).
  useEffect(() => {
    if (!pending) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [pending]);

  useEffect(() => {
    const read = () => {
      AlarmCore.getTest()
        .then(setTest)
        .catch(() => setTest(null));
    };
    read();
    const sub = AlarmCore.addReadinessListener(read);
    return () => sub.remove();
  }, []);

  const start = async () => {
    setNote(null);
    try {
      await AlarmCore.scheduleTest();
      setTest(await AlarmCore.getTest());
    } catch (e) {
      setNote(
        e instanceof AlarmCoreError && e.code === 'TEST_BLOCKED'
          ? t('onboarding.test.blocked')
          : t('error.generic'),
      );
    }
  };

  const cancel = async () => {
    try {
      await AlarmCore.cancelTest();
      setTest(await AlarmCore.getTest());
    } catch {
      setNote(t('error.generic'));
    }
  };

  if (test?.state === 'succeeded') {
    return (
      <StepLayout
        title={t('onboarding.test.title')}
        body={t('onboarding.test.success')}
        primary={{
          label: t('onboarding.finish'),
          onPress: () => onFinish('done'),
          testID: 'test-finish',
        }}
      />
    );
  }

  if (pending && test.at != null) {
    const at = new Date(test.at);
    const seconds = Math.max(0, Math.ceil((test.at - now) / 1000));
    const time = formatTime(at.getHours(), at.getMinutes());
    return (
      <StepLayout
        title={t('onboarding.test.title')}
        body={t('onboarding.test.pending', { time, ...timeParams(at.getHours(), at.getMinutes()) })}
        note={
          note ??
          (silent ? t('onboarding.test.silent') : t('onboarding.test.countdown', { seconds }))
        }
        secondary={{
          label: t('onboarding.test.cancel'),
          onPress: () => void cancel(),
          testID: 'test-cancel',
        }}
        quiet={{
          label: t('onboarding.test.later'),
          onPress: () => onFinish('skipped'),
          testID: 'test-later',
        }}
      />
    );
  }

  return (
    <StepLayout
      title={t(allSet ? 'onboarding.allSet.title' : 'onboarding.test.title')}
      body={t(allSet ? 'onboarding.allSet.body' : 'onboarding.test.body')}
      note={note ?? (silent ? t('onboarding.test.silent') : null)}
      primary={{
        label: t('onboarding.test.action'),
        onPress: () => void start(),
        testID: 'test-start',
      }}
      quiet={{
        label: t('onboarding.test.later'),
        onPress: () => onFinish('skipped'),
        testID: 'test-later',
      }}
    />
  );
}
