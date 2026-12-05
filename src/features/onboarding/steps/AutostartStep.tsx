import { useState } from 'react';
import { AlarmCore } from '@/modules/alarm-core';
import { useI18n } from '@/src/shared/i18n';
import { makerName } from '@/src/features/readiness/evaluate';
import { StepLayout } from './StepLayout';

export interface AutostartStepProps {
  family: string | null;
  onDone: () => void;
  onSkip: () => void;
}

/**
 * Manufacturer autostart (FR-008, FR-009). The setting cannot be read, so after the screen
 * opens the user tells us whether they turned it on. Restart evidence later overrides this
 * answer if it turns out wrong (FR-011).
 */
export function AutostartStep({ family, onDone, onSkip }: AutostartStepProps) {
  const { t } = useI18n();
  const maker = makerName(family);
  const [opened, setOpened] = useState<'screen' | 'fallback' | 'none' | null>(null);
  const [failed, setFailed] = useState(false);

  const open = async () => {
    setFailed(false);
    try {
      const result = await AlarmCore.openReadinessFix('autostart');
      setOpened(result.opened);
    } catch {
      setFailed(true);
    }
  };

  const answer = async (on: boolean) => {
    try {
      await AlarmCore.confirmAutostart(on);
    } catch {
      // The restart check still tells the truth later; do not block onboarding on this.
    }
    if (on) onDone();
    else onSkip();
  };

  const asked = opened != null;
  const note = failed
    ? t('error.generic')
    : opened === 'fallback' || opened === 'none'
      ? t('onboarding.autostart.fallback')
      : null;

  return (
    <StepLayout
      title={t('onboarding.autostart.title', { maker })}
      body={asked ? t('onboarding.autostart.question') : t('onboarding.autostart.body', { maker })}
      note={note}
      primary={
        asked
          ? {
              label: t('onboarding.autostart.yes'),
              onPress: () => void answer(true),
              testID: 'autostart-yes',
            }
          : {
              label: t('onboarding.openSetting'),
              onPress: () => void open(),
              testID: 'step-action',
            }
      }
      secondary={
        asked
          ? {
              label: t('onboarding.openSetting'),
              onPress: () => void open(),
              testID: 'autostart-reopen',
            }
          : undefined
      }
      quiet={
        asked
          ? {
              label: t('onboarding.autostart.no'),
              onPress: () => void answer(false),
              testID: 'autostart-no',
            }
          : { label: t('onboarding.skip'), onPress: onSkip, testID: 'step-skip' }
      }
    />
  );
}
