import type { Alarm, RingState } from '@/modules/alarm-core';
import { useI18n } from '@/src/shared/i18n';
import { Sentence } from '@/src/shared/components/Sentence';
import { formatDuration } from '../duration';
import { weekdayName } from '../describe';
import { dayRelation, findNextAlarm } from '../nextAlarm';

export interface NextAlarmSentenceProps {
  alarms: Alarm[];
  ring: RingState | null;
  now: Date;
  onEdit: (alarmId: string) => void;
  onAdd: () => void;
}

/** "Sonraki alarm yarın 07:00'de. 7 saat 20 dakika sonra çalacak." (FR-018). */
export function NextAlarmSentence({ alarms, ring, now, onEdit, onAdd }: NextAlarmSentenceProps) {
  const i18n = useI18n();
  const { t, sentence, formatTime, timeParams } = i18n;
  const next = findNextAlarm(alarms, ring, now);

  if (!next) {
    return (
      <Sentence
        testID="next-alarm"
        segments={sentence('home.none')}
        slots={{
          add: { text: t('home.none.add'), a11yLabel: t('editor.slot.add.a11y'), onPress: onAdd },
        }}
      />
    );
  }

  const hour = next.at.getHours();
  const minute = next.at.getMinutes();
  const time = formatTime(hour, minute);
  const duration = formatDuration(i18n, next.at.getTime() - now.getTime());
  const relation = dayRelation(next.at, now);
  const key = next.snoozed
    ? 'home.next.snoozed'
    : relation === 'today'
      ? 'home.next.today'
      : relation === 'tomorrow'
        ? 'home.next.tomorrow'
        : 'home.next.weekday';

  return (
    <Sentence
      testID="next-alarm"
      segments={sentence(key, {
        ...timeParams(hour, minute),
        duration,
        weekday: weekdayName(i18n, next.at),
      })}
      slots={{
        time: {
          text: time,
          a11yLabel: t('editor.slot.time.a11y', { value: time }),
          onPress: () => onEdit(next.alarm.id),
        },
      }}
    />
  );
}
