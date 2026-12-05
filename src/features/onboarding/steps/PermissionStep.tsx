import { useState } from 'react';
import { AlarmCore, type ReadinessKey } from '@/modules/alarm-core';
import { useI18n, type MessageKey } from '@/src/shared/i18n';
import { requestNotifications } from '@/src/features/readiness/notifications';
import { StepLayout } from './StepLayout';

export type PermissionStepKey = Extract<
  ReadinessKey,
  'notifications' | 'exactAlarms' | 'fullScreen' | 'overlay' | 'battery' | 'lockScreen'
>;

export interface PermissionStepProps {
  stepKey: PermissionStepKey;
  /** Called when the permission is granted right here (in-app prompt). */
  onDone: () => void;
  onSkip: () => void;
}

const ACTION: Record<PermissionStepKey, MessageKey> = {
  notifications: 'onboarding.notifications.action',
  exactAlarms: 'onboarding.openSetting',
  fullScreen: 'onboarding.openSetting',
  overlay: 'onboarding.openSetting',
  battery: 'onboarding.battery.action',
  lockScreen: 'onboarding.openSetting',
};

/**
 * Explains one permission before asking for it (FR-002). Settings screens are opened with
 * openReadinessFix; the host re-checks when the user comes back and advances on its own.
 */
export function PermissionStep({ stepKey, onDone, onSkip }: PermissionStepProps) {
  const { t } = useI18n();
  const [note, setNote] = useState<string | null>(null);

  const act = async () => {
    setNote(null);
    try {
      if (stepKey === 'notifications') {
        const result = await requestNotifications();
        if (result === 'granted') {
          onDone();
          return;
        }
        if (result === 'blocked') {
          // The system will not ask again: send the user to the switch (spec edge case).
          setNote(t('onboarding.notifications.denied'));
          await AlarmCore.openReadinessFix('notifications');
        }
        return;
      }
      await AlarmCore.openReadinessFix(stepKey);
    } catch {
      setNote(t('error.generic'));
    }
  };

  return (
    <StepLayout
      title={t(`onboarding.${stepKey}.title` as MessageKey)}
      body={t(`onboarding.${stepKey}.body` as MessageKey)}
      note={note}
      primary={{ label: t(ACTION[stepKey]), onPress: () => void act(), testID: 'step-action' }}
      quiet={{ label: t('onboarding.skip'), onPress: onSkip, testID: 'step-skip' }}
    />
  );
}
