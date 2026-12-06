import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AlarmCore, AlarmCoreError } from '@/modules/alarm-core';
import { useI18n, type MessageKey } from '@/src/shared/i18n';
import { spacing } from '@/src/shared/theme/tokens';
import { Button } from '@/src/shared/components/Button';
import { Text } from '@/src/shared/components/Text';
import { PinPad } from './PinPad';

export interface PinSetupProps {
  /** 'new' explains why on the first mission; 'change' is the reset (FR-003). */
  mode: 'new' | 'change';
  onDone: () => void;
  onCancel: () => void;
  /** False when the surrounding sheet already offers the way out. */
  showCancel?: boolean;
  /** False when the surrounding sheet already shows the title. */
  showTitle?: boolean;
}

/** 005 US1: enter 4 digits, then the same 4 again (FR-001, FR-002). */
export function PinSetup({
  mode,
  onDone,
  onCancel,
  showCancel = true,
  showTitle = true,
}: PinSetupProps) {
  const { t } = useI18n();
  const [first, setFirst] = useState<string | null>(null);
  const [value, setValue] = useState('');
  const [message, setMessage] = useState<MessageKey | null>(null);
  const [busy, setBusy] = useState(false);

  const complete = async (pin: string) => {
    if (first == null) {
      setFirst(pin);
      setValue('');
      setMessage(null);
      return;
    }
    if (pin !== first) {
      setFirst(null);
      setValue('');
      setMessage('pin.mismatch');
      return;
    }
    setBusy(true);
    try {
      await AlarmCore.setEmergencyPin(pin);
      onDone();
    } catch (error) {
      setFirst(null);
      setValue('');
      setMessage(
        error instanceof AlarmCoreError && error.code === 'PIN_BUSY' ? 'pin.busy' : 'error.generic',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.wrap} testID="pin-setup">
      {showTitle ? (
        <Text variant="title" accessibilityRole="header">
          {t(mode === 'new' ? 'pin.title.new' : 'pin.title.change')}
        </Text>
      ) : null}
      {mode === 'new' ? <Text variant="body">{t('pin.why')}</Text> : null}
      <Text variant="body" color="inkDim" accessibilityLiveRegion="polite" testID="pin-step">
        {t(first == null ? 'pin.enter' : 'pin.confirm')}
      </Text>
      {message ? (
        <Text variant="body" color="danger" accessibilityLiveRegion="polite" testID="pin-message">
          {t(message)}
        </Text>
      ) : null}
      <PinPad
        value={value}
        onChange={setValue}
        onComplete={(pin) => void complete(pin)}
        disabled={busy}
      />
      {showCancel ? (
        <Button variant="quiet" label={t('pin.cancel')} onPress={onCancel} testID="pin-cancel" />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing[3] },
});
