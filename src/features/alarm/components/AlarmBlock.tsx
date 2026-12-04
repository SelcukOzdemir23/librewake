import { useRef } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, View } from 'react-native';
import type { Alarm } from '@/modules/alarm-core';
import { useI18n } from '@/src/shared/i18n';
import { motion, radius, spacing, touchTarget } from '@/src/shared/theme/tokens';
import { useTheme } from '@/src/shared/theme/useTheme';
import { Text } from '@/src/shared/components/Text';
import { Toggle } from '@/src/shared/components/Toggle';
import { describeDays } from '../describe';

export interface AlarmBlockProps {
  alarm: Alarm;
  snoozedUntil: number | null;
  onToggle: (enabled: boolean) => void;
  onEdit: () => void;
  onRequestDelete: () => void;
}

const SWIPE_DELETE = 96;

/**
 * One alarm on home (FR-019): time, repeat pattern in words, label, on/off. Tap edits;
 * swiping left asks to delete (delete is also on the edit screen).
 */
export function AlarmBlock({ alarm, snoozedUntil, onToggle, onEdit, onRequestDelete }: AlarmBlockProps) {
  const i18n = useI18n();
  const { t, formatTime } = i18n;
  const { colors, reduceMotion } = useTheme();
  const shift = useRef(new Animated.Value(0)).current;

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dx < -12 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
      onPanResponderMove: (_, g) => shift.setValue(Math.min(0, g.dx)),
      onPanResponderRelease: (_, g) => {
        if (g.dx < -SWIPE_DELETE) onRequestDelete();
        Animated.timing(shift, {
          toValue: 0,
          duration: reduceMotion ? 0 : motion.quick,
          useNativeDriver: true,
        }).start();
      },
      onPanResponderTerminate: () => shift.setValue(0),
    }),
  ).current;

  const time = formatTime(alarm.hour, alarm.minute);
  const days = describeDays(i18n, alarm.repeatDays);
  const detail = [days, alarm.label].filter(Boolean).join(' · ');
  const disabled = !alarm.enabled;

  return (
    <Animated.View {...pan.panHandlers} style={{ transform: [{ translateX: shift }] }}>
      <View
        style={[
          styles.block,
          disabled
            ? [styles.disabled, { borderColor: colors.line }]
            : { backgroundColor: colors.surface, borderColor: colors.line },
        ]}
      >
        <Pressable
          onPress={onEdit}
          style={styles.main}
          accessibilityRole="button"
          accessibilityLabel={t('block.a11y', { time, days, label: alarm.label })}
          accessibilityActions={[{ name: 'delete', label: t('block.delete') }]}
          onAccessibilityAction={(e) => {
            if (e.nativeEvent.actionName === 'delete') onRequestDelete();
          }}
          testID={`alarm-${alarm.id}`}
        >
          <Text variant="timeL" color={disabled ? 'inkDim' : 'ink'}>
            {time}
          </Text>
          <Text variant="label" color="inkDim">
            {detail}
          </Text>
          {snoozedUntil != null ? (
            <Text variant="label" color="ink">
              {t('block.snoozed', {
                time: formatTime(new Date(snoozedUntil).getHours(), new Date(snoozedUntil).getMinutes()),
              })}
            </Text>
          ) : null}
        </Pressable>
        <Toggle
          testID={`toggle-${alarm.id}`}
          value={alarm.enabled}
          onValueChange={onToggle}
          accessibilityLabel={t('block.toggle.a11y', { time })}
        />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  block: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.block,
    borderWidth: 1,
    paddingLeft: spacing[4],
    paddingRight: spacing[2],
    paddingVertical: spacing[3],
    minHeight: touchTarget + spacing[6],
  },
  disabled: {
    borderStyle: 'dashed',
  },
  main: {
    flex: 1,
    gap: spacing[1],
  },
});
