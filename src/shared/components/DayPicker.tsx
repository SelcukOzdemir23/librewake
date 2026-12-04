import { StyleSheet, View } from 'react-native';
import type { IsoWeekday } from '@/modules/alarm-core';
import { useI18n, type MessageKey } from '@/src/shared/i18n';
import { spacing } from '@/src/shared/theme/tokens';
import {
  ALL_DAYS,
  WEEKDAYS,
  WEEKEND,
  dayPreset,
} from '@/src/features/alarm/describe';
import { Choice } from './Choice';

export interface DayPickerProps {
  value: IsoWeekday[];
  onChange: (days: IsoWeekday[]) => void;
}

const PRESETS: { key: 'once' | 'weekdays' | 'weekend' | 'everyday'; days: IsoWeekday[] }[] = [
  { key: 'once', days: [] },
  { key: 'weekdays', days: WEEKDAYS },
  { key: 'weekend', days: WEEKEND },
  { key: 'everyday', days: ALL_DAYS },
];

/** Presets plus seven day toggles; emits sorted ISO weekdays (data-model.md Alarm.repeatDays). */
export function DayPicker({ value, onChange }: DayPickerProps) {
  const { t } = useI18n();
  const preset = dayPreset(value);
  const toggle = (day: IsoWeekday) => {
    const next = value.includes(day) ? value.filter((d) => d !== day) : [...value, day];
    onChange([...next].sort() as IsoWeekday[]);
  };
  return (
    <View style={styles.wrap}>
      <View style={styles.presets}>
        {PRESETS.map((p) => (
          <Choice
            key={p.key}
            testID={`days-${p.key}`}
            label={t(`editor.days.${p.key}` as MessageKey)}
            selected={preset === p.key}
            onPress={() => onChange([...p.days])}
          />
        ))}
      </View>
      <View style={styles.days}>
        {ALL_DAYS.map((day) => (
          <Choice
            key={day}
            compact
            testID={`day-${day}`}
            label={t(`day.short.${day}` as MessageKey)}
            accessibilityLabel={t(`day.long.${day}` as MessageKey)}
            selected={value.includes(day)}
            onPress={() => toggle(day)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing[4] },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  days: { flexDirection: 'row', gap: spacing[1] },
});
