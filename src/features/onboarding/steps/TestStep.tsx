import { useEffect, useState } from 'react';
import { AlarmCore, AlarmCoreError, type TestAlarm } from '@/modules/alarm-core';
import { useI18n } from '@/src/shared/i18n';
import { StepLayout } from './StepLayout';

export interface TestStepProps {
  /** Alarm volume is zero: warn that the test will only vibrate (spec edge case). */
  silent: boolean;
  onFinish: (result: 'done' | 'skipped') => void;
}

/**
 * The test alarm (FR-012..015): main action of the last step, with a quiet "Not now".
 * It rings through the real ring path; success is reported by the native side.
 */
export function TestStep({ silent, onFinish }: TestStepProps) {
  const { t, formatTime, timeParams } = useI18n();
  const [test, setTest] = useState<TestAlarm | null>(null);
  const [note, setNote] = useState<string | null>(null);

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

  if ((test?.state === 'pending' || test?.state === 'ringing') && test.at != null) {
    const at = new Date(test.at);
    const time = formatTime(at.getHours(), at.getMinutes());
    return (
      <StepLayout
        title={t('onboarding.test.title')}
        body={t('onboarding.test.pending', { time, ...timeParams(at.getHours(), at.getMinutes()) })}
        note={silent ? t('onboarding.test.silent') : note}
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
      title={t('onboarding.test.title')}
      body={t('onboarding.test.body')}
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
