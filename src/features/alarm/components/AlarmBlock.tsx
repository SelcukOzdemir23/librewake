import { useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, View } from 'react-native';
import type { Alarm } from '@/modules/alarm-core';
import { useI18n } from '@/src/shared/i18n';
import { motion, radius, spacing, touchTarget } from '@/src/shared/theme/tokens';
import { useTheme } from '@/src/shared/theme/useTheme';
import { Text } from '@/src/shared/components/Text';
import { Toggle } from '@/src/shared/components/Toggle';
import { Glyph } from '@/src/shared/components/Glyph';
import { describeMissionBlock, missionColor, missionGlyph } from '@/src/features/missions/missions';
import { describeDays } from '../describe';

export interface AlarmBlockProps {
  alarm: Alarm;
  snoozedUntil: number | null;
  onToggle: (enabled: boolean) => void;
  onEdit: () => void;
  /** Delete right away: the swipe plus the revealed button is the confirmation. */
  onDelete: () => void;
  /** Ask first (screen-reader action), via the confirmation sheet. */
  onRequestDelete: () => void;
}

/** Width of the delete action revealed behind the block. */
const ACTION_WIDTH = 104;
/** Swipe distance after which the action stays open. */
const OPEN_AT = 56;

/**
 * One alarm on home (FR-019): time, repeat pattern in words, label, on/off.
 * Tap edits. Swipe left reveals a large delete button; delete is also on the edit screen.
 */
export function AlarmBlock({
  alarm,
  snoozedUntil,
  onToggle,
  onEdit,
  onDelete,
  onRequestDelete,
}: AlarmBlockProps) {
  const i18n = useI18n();
  const { t, formatTime } = i18n;
  const { colors, reduceMotion } = useTheme();
  const shift = useRef(new Animated.Value(0)).current;
  const open = useRef(false);
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    const id = shift.addListener(({ value }) => setRevealed(value < -0.5));
    return () => shift.removeListener(id);
  }, [shift]);

  const settle = (toOpen: boolean) => {
    open.current = toOpen;
    Animated.timing(shift, {
      toValue: toOpen ? -ACTION_WIDTH : 0,
      duration: reduceMotion ? 0 : motion.quick,
      useNativeDriver: true,
    }).start();
  };

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
      onPanResponderMove: (_, g) => {
        const base = open.current ? -ACTION_WIDTH : 0;
        shift.setValue(Math.max(-ACTION_WIDTH * 1.2, Math.min(0, base + g.dx)));
      },
      onPanResponderRelease: (_, g) => {
        const base = open.current ? -ACTION_WIDTH : 0;
        settle(base + g.dx < -OPEN_AT);
      },
      onPanResponderTerminate: () => settle(open.current),
    }),
  ).current;

  const time = formatTime(alarm.hour, alarm.minute);
  const days = describeDays(i18n, alarm.repeatDays);
  const missionText = describeMissionBlock(i18n, alarm.mission);
  const checkText = alarm.awakeCheckMinutes != null ? t('block.check') : null;
  const joined = [days, missionText, checkText, alarm.label].filter(Boolean).join(' · ');
  // The detail line starts like a sentence ("On weekdays · …").
  const detail = joined.charAt(0).toLocaleUpperCase(i18n.locale) + joined.slice(1);
  const disabled = !alarm.enabled;
  const mission = alarm.mission.type === 'none' ? null : alarm.mission.type;
  // DESIGN.md §2: an enabled mission alarm is filled with its color, text in on-mission.
  const filled = !disabled && mission != null;
  const ink = filled ? 'onMission' : disabled ? 'inkDim' : 'ink';
  const dim = filled ? 'onMissionDim' : 'inkDim';

  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={onDelete}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[
          styles.action,
          { backgroundColor: colors.danger },
          // Hidden at rest, so its edge never shows around the block's rounded corners.
          { opacity: revealed ? 1 : 0 },
        ]}
        testID={`delete-${alarm.id}`}
      >
        <Text variant="title" color="bg" align="center">
          {t('block.delete')}
        </Text>
      </Pressable>
      <Animated.View {...pan.panHandlers} style={{ transform: [{ translateX: shift }] }}>
        <View
          style={[
            styles.block,
            disabled
              ? [styles.disabled, { borderColor: colors.line, backgroundColor: colors.bg }]
              : filled
                ? { backgroundColor: colors[missionColor(mission)], borderColor: 'transparent' }
                : { backgroundColor: colors.surface, borderColor: colors.line },
          ]}
        >
          <Pressable
            onPress={() => (open.current ? settle(false) : onEdit())}
            style={styles.main}
            accessibilityRole="button"
            accessibilityLabel={t('block.a11y', {
              time,
              days: [days, missionText].filter(Boolean).join(', '),
              label: alarm.label,
            })}
            accessibilityActions={[{ name: 'delete', label: t('block.delete') }]}
            onAccessibilityAction={(e) => {
              if (e.nativeEvent.actionName === 'delete') onRequestDelete();
            }}
            testID={`alarm-${alarm.id}`}
          >
            <View style={styles.timeRow}>
              <Text variant="timeL" color={ink}>
                {time}
              </Text>
              {mission ? (
                <Glyph
                  name={missionGlyph(mission)}
                  color={filled ? colors.onMission : colors.inkDim}
                />
              ) : null}
            </View>
            <Text variant="label" color={dim}>
              {detail}
            </Text>
            {snoozedUntil != null ? (
              <Text variant="label" color={ink}>
                {t('block.snoozed', {
                  time: formatTime(
                    new Date(snoozedUntil).getHours(),
                    new Date(snoozedUntil).getMinutes(),
                  ),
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
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: radius.block,
    overflow: 'hidden',
  },
  action: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    width: ACTION_WIDTH,
    justifyContent: 'center',
    borderRadius: radius.block,
  },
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
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  main: {
    flex: 1,
    gap: spacing[1],
  },
});
