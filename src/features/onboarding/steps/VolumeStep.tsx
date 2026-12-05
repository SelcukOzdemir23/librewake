import { useState } from 'react';
import { AlarmCore } from '@/modules/alarm-core';
import { useI18n } from '@/src/shared/i18n';
import { StepLayout } from './StepLayout';

export interface VolumeStepProps {
  percent: number;
  onDone: () => void;
  onSkip: () => void;
}

/** Low alarm volume (FR-019): raised to 70% only when the user taps. */
export function VolumeStep({ percent, onDone, onSkip }: VolumeStepProps) {
  const { t } = useI18n();
  const [failed, setFailed] = useState(false);

  const raise = async () => {
    setFailed(false);
    try {
      await AlarmCore.raiseAlarmVolume();
      onDone();
    } catch {
      // Some phones forbid it; open sound settings instead.
      try {
        await AlarmCore.openReadinessFix('volume');
      } catch {
        setFailed(true);
      }
    }
  };

  return (
    <StepLayout
      title={t('onboarding.volume.title')}
      body={t('onboarding.volume.body', { percent })}
      note={failed ? t('error.generic') : null}
      noteTone="danger"
      primary={{
        label: t('onboarding.volume.action'),
        onPress: () => void raise(),
        testID: 'step-action',
      }}
      quiet={{ label: t('onboarding.skip'), onPress: onSkip, testID: 'step-skip' }}
    />
  );
}
