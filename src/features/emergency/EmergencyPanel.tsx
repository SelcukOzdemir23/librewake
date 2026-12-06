import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AlarmCore, type EmergencyState } from '@/modules/alarm-core';
import { useI18n, type MessageKey } from '@/src/shared/i18n';
import { spacing } from '@/src/shared/theme/tokens';
import { Button } from '@/src/shared/components/Button';
import { Text } from '@/src/shared/components/Text';
import { PinPad } from './PinPad';

export interface EmergencyPanelProps {
  emergency: EmergencyState;
  onClose: () => void;
  onError: () => void;
}

/**
 * 005 US2: the PIN pad behind "Emergency stop". The alarm keeps ringing the whole time;
 * the right PIN ends it natively and the ring screen closes. Plain words, no jokes.
 */
export function EmergencyPanel({ emergency, onClose, onError }: EmergencyPanelProps) {
  const { t } = useI18n();
  const [value, setValue] = useState('');
  const [message, setMessage] = useState<MessageKey | null>(
    emergency === 'usedToday'
      ? 'ring.emergency.usedToday'
      : emergency === 'paused'
        ? 'ring.emergency.paused'
        : null,
  );
  const [busy, setBusy] = useState(false);
  const blocked = emergency === 'usedToday';

  const submit = async (pin: string) => {
    setBusy(true);
    try {
      const { result } = await AlarmCore.emergencyStop(pin);
      setValue('');
      if (result === 'wrong') setMessage('ring.emergency.wrong');
      else if (result === 'paused') setMessage('ring.emergency.paused');
      else if (result === 'usedToday') setMessage('ring.emergency.usedToday');
      else if (result === 'noPin') {
        await AlarmCore.startMathFallback();
        onClose();
      }
    } catch {
      onError();
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.wrap} testID="emergency-panel">
      <Text variant="title" accessibilityRole="header">
        {t('ring.emergency')}
      </Text>
      <Text
        variant="body"
        color={message && message !== 'ring.emergency.usedToday' ? 'danger' : 'ink'}
        accessibilityLiveRegion="polite"
        testID="emergency-message"
      >
        {t(message ?? 'ring.emergency.prompt')}
      </Text>
      {blocked ? null : (
        <PinPad
          value={value}
          onChange={setValue}
          onComplete={(pin) => void submit(pin)}
          disabled={busy}
        />
      )}
      <Button variant="quiet" label={t('ring.emergency.close')} onPress={onClose} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing[3] },
});
