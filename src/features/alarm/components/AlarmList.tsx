import { useRef, useMemo } from 'react';
import {
  View,
  FlatList,
  Pressable,
  Animated,
  PanResponder,
  StyleSheet,
  type GestureResponderEvent,
  type PanResponderGestureState,
} from 'react-native';
import { colors, spacing, rounded } from '@/src/shared/theme/tokens';
import { Text } from '@/src/shared/components';
import { useAlarmStore, formatRepeatDays, formatTime, type Alarm } from '../store';

/* ── Swipeable Alarm Item ────────────────────────────── */
function SwipeableAlarmItem({
  alarm,
  onToggle,
  onDelete,
  onPress,
}: {
  alarm: Alarm;
  onToggle: () => void;
  onDelete: () => void;
  onPress: () => void;
}) {
  const translateX = useRef(new Animated.Value(0)).current;
  const DELETE_THRESHOLD = -80;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_: GestureResponderEvent, gs: PanResponderGestureState) =>
          Math.abs(gs.dx) > 10 && Math.abs(gs.dx) > Math.abs(gs.dy),
        onPanResponderMove: (_, gs) => {
          if (gs.dx < 0) {
            translateX.setValue(Math.max(gs.dx, -120));
          }
        },
        onPanResponderRelease: (_, gs) => {
          if (gs.dx < DELETE_THRESHOLD) {
            Animated.spring(translateX, {
              toValue: -120,
              useNativeDriver: true,
            }).start(() => onDelete());
          } else {
            Animated.spring(translateX, {
              toValue: 0,
              useNativeDriver: true,
            }).start();
          }
        },
      }),
    [onDelete, translateX],
  );

  const missionInfo: Record<string, { label: string; icon: string }> = {
    none: { label: '', icon: '' },
    math: { label: 'Matematik', icon: '∑' },
    photo: { label: 'Fotoğraf', icon: '◻' },
    step: { label: 'Adım', icon: '↗' },
  };

  const info = missionInfo[alarm.missionType] ?? missionInfo.none;

  return (
    <View style={styles.swipeContainer}>
      {/* Delete background */}
      <View style={styles.deleteBackground}>
        <View style={styles.deleteIcon}>
          <View style={styles.trashLid} />
          <View style={styles.trashBody} />
        </View>
      </View>

      {/* Alarm card */}
      <Animated.View
        style={[{ transform: [{ translateX }] }]}
        {...panResponder.panHandlers}
      >
        <Pressable
          style={({ pressed }) => [
            styles.alarmCard,
            alarm.isActive && styles.alarmCardActive,
            pressed && { backgroundColor: colors.surfaceElevated },
          ]}
          onPress={onPress}
        >
          <View style={styles.alarmLeft}>
            <Text
              variant="clockDisplay"
              color="textPrimary"
              style={{ fontSize: 48, lineHeight: 48 }}
            >
              {formatTime(alarm.hour, alarm.minute)}
            </Text>
            {alarm.label ? (
              <Text variant="bodySm" color="textSecondary">
                {alarm.label}
              </Text>
            ) : null}
          </View>

          <View style={styles.alarmRight}>
            <Pressable
              onPress={onToggle}
              style={({ pressed }) => [
                styles.toggle,
                alarm.isActive && styles.toggleActive,
                pressed && { opacity: 0.8 },
              ]}
              accessibilityLabel={alarm.isActive ? 'Alarmı kapat' : 'Alarmı aç'}
              accessibilityRole="switch"
              accessibilityState={{ checked: alarm.isActive }}
            >
              <View
                style={[
                  styles.toggleKnob,
                  alarm.isActive && styles.toggleKnobActive,
                ]}
              />
            </Pressable>
          </View>

          {/* Bottom info row */}
          <View style={styles.alarmBottom}>
            {alarm.missionType !== 'none' ? (
              <View style={styles.missionBadge}>
                <Text variant="bodySm" color="accent" style={{ fontSize: 11 }}>
                  {info.icon}
                </Text>
              </View>
            ) : null}
            <Text variant="bodySm" color="textMuted">
              {formatRepeatDays(alarm.repeatDays)}
            </Text>
            {alarm.missionType !== 'none' ? (
              <Text variant="bodySm" color="textMuted">
                {' · '}
                {info.label}
              </Text>
            ) : null}
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

/* ── Main AlarmList ──────────────────────────────────── */
export function AlarmList() {
  const alarms = useAlarmStore((s) => s.alarms);
  const toggleAlarm = useAlarmStore((s) => s.toggleAlarm);
  const removeAlarm = useAlarmStore((s) => s.removeAlarm);

  if (alarms.length === 0) {
    return (
      <View style={styles.emptyState}>
        <Text variant="bodyMd" color="textSecondary">
          Henüz alarm yok
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      data={alarms}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <SwipeableAlarmItem
          alarm={item}
          onToggle={() => toggleAlarm(item.id)}
          onDelete={() => removeAlarm(item.id)}
          onPress={() => {}}
        />
      )}
      contentContainerStyle={styles.list}
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm,
    paddingBottom: 100,
  },
  swipeContainer: {
    position: 'relative',
  },
  deleteBackground: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 120,
    backgroundColor: colors.danger,
    borderRadius: rounded.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteIcon: {
    width: 28,
    height: 32,
    alignItems: 'center',
  },
  trashLid: {
    width: 16,
    height: 4,
    backgroundColor: colors.textPrimary,
    borderRadius: 1,
    marginBottom: 2,
  },
  trashBody: {
    width: 20,
    height: 22,
    borderWidth: 2,
    borderColor: colors.textPrimary,
    borderRadius: 2,
    backgroundColor: 'transparent',
  },
  alarmCard: {
    backgroundColor: colors.surface,
    borderRadius: rounded.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  alarmCardActive: {
    borderColor: colors.accent,
  },
  alarmLeft: {
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  alarmRight: {
    position: 'absolute',
    right: spacing.md,
    top: spacing.md,
  },
  toggle: {
    width: 48,
    height: 28,
    borderRadius: rounded.pill,
    backgroundColor: colors.border,
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  toggleActive: {
    backgroundColor: colors.accent,
  },
  toggleKnob: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.textPrimary,
  },
  toggleKnobActive: {
    alignSelf: 'flex-end',
  },
  alarmBottom: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  missionBadge: {
    width: 20,
    height: 20,
    borderRadius: 4,
    backgroundColor: colors.accentSoft,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.xs,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
