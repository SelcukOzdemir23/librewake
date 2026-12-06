import { StyleSheet, View } from 'react-native';
import { CHECK_DEFAULT, CHECK_MAX, CHECK_MIN } from '@/modules/alarm-core';
import { useI18n } from '@/src/shared/i18n';
import { spacing } from '@/src/shared/theme/tokens';
import { Choice } from '@/src/shared/components/Choice';
import { StepButton } from '@/src/shared/components/Stepper';
import { Text } from '@/src/shared/components/Text';

export interface CheckPickerProps {
  /** null = off, else 1–10 minutes (data-model.md Alarm.awakeCheckMinutes). */
  value: number | null;
  onChange: (value: number | null) => void;
}

/** 004: the "Are you awake?" check per alarm: off, or a delay of 1–10 minutes. */
export function CheckPicker({ value, onChange }: CheckPickerProps) {
  const { t } = useI18n();
  const on = value != null;
  const minutes = value ?? CHECK_DEFAULT;
  return (
    <View style={styles.wrap}>
      <Text variant="body" color="inkDim">
        {t('sheet.check.body')}
      </Text>
      <View style={styles.row}>
        <Choice
          testID="check-off"
          label={t('sheet.check.off')}
          selected={!on}
          onPress={() => onChange(null)}
        />
        <Choice
          testID="check-on"
          label={t('sheet.check.minutes', { minutes })}
          selected={on}
          onPress={() => onChange(minutes)}
        />
      </View>
      {on ? (
        <View
          style={styles.row}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={t('sheet.check.title')}
          accessibilityValue={{ min: CHECK_MIN, max: CHECK_MAX, now: minutes }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => {
            const delta = e.nativeEvent.actionName === 'increment' ? 1 : -1;
            onChange(Math.min(CHECK_MAX, Math.max(CHECK_MIN, minutes + delta)));
          }}
        >
          <StepButton
            sign="−"
            label={t('sheet.check.less')}
            disabled={minutes <= CHECK_MIN}
            onPress={() => onChange(minutes - 1)}
          />
          <Text variant="timeL" align="center" style={styles.value}>
            {t('sheet.check.minutes', { minutes })}
          </Text>
          <StepButton
            sign="+"
            label={t('sheet.check.more')}
            disabled={minutes >= CHECK_MAX}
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
  value: { flex: 1 },
});
