import { Pressable, StyleSheet, View } from 'react-native';
import { SNOOZE_DEFAULT, SNOOZE_MAX, SNOOZE_MIN } from '@/modules/alarm-core';
import { useI18n } from '@/src/shared/i18n';
import { radius, spacing, touchTarget } from '@/src/shared/theme/tokens';
import { useTheme } from '@/src/shared/theme/useTheme';
import { Choice } from './Choice';
import { Text } from './Text';

export interface SnoozeStepperProps {
  /** null = off, else 1–10 (data-model.md Alarm.snoozeMinutes). */
  value: number | null;
  onChange: (value: number | null) => void;
}

export function StepButton({
  sign,
  label,
  disabled,
  onPress,
}: {
  sign: '−' | '+';
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={[styles.step, { borderColor: colors.line }]}
    >
      <Text variant="title" color={disabled ? 'line' : 'ink'} align="center">
        {sign}
      </Text>
    </Pressable>
  );
}

/** Snooze editor: off, or 1–10 minutes with −/+ steps. */
export function SnoozeStepper({ value, onChange }: SnoozeStepperProps) {
  const { t } = useI18n();
  const on = value != null;
  const minutes = value ?? SNOOZE_DEFAULT;
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Choice
          testID="snooze-off"
          label={t('sheet.snooze.off')}
          selected={!on}
          onPress={() => onChange(null)}
        />
        <Choice
          testID="snooze-on"
          label={t('sheet.snooze.minutes', { minutes })}
          selected={on}
          onPress={() => onChange(minutes)}
        />
      </View>
      {on ? (
        <View
          style={styles.row}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={t('sheet.snooze.title')}
          accessibilityValue={{ min: SNOOZE_MIN, max: SNOOZE_MAX, now: minutes }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => {
            const delta = e.nativeEvent.actionName === 'increment' ? 1 : -1;
            onChange(Math.min(SNOOZE_MAX, Math.max(SNOOZE_MIN, minutes + delta)));
          }}
        >
          <StepButton
            sign="−"
            label={t('sheet.snooze.less')}
            disabled={minutes <= SNOOZE_MIN}
            onPress={() => onChange(minutes - 1)}
          />
          <Text variant="timeL" align="center" style={styles.value}>
            {t('sheet.snooze.minutes', { minutes })}
          </Text>
          <StepButton
            sign="+"
            label={t('sheet.snooze.more')}
            disabled={minutes >= SNOOZE_MAX}
            onPress={() => onChange(minutes + 1)}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing[4] },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  step: {
    width: touchTarget,
    height: touchTarget,
    borderWidth: 1,
    borderRadius: radius.button,
    justifyContent: 'center',
  },
  value: { flex: 1 },
});
