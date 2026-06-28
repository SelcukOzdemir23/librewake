import { View, Text, FlatList, StyleSheet } from 'react-native';
import { colors, spacing, typography, rounded } from '@/src/shared/theme/tokens';
import { useAlarmStore, type Alarm } from '../store';

function AlarmItem({ alarm }: { alarm: Alarm }) {
  const timeString = `${String(alarm.hour).padStart(2, '0')}:${String(alarm.minute).padStart(2, '0')}`;

  return (
    <View style={[styles.alarmCard, alarm.isActive && styles.alarmCardActive]}>
      <View style={styles.alarmLeft}>
        <Text style={styles.alarmTime}>{timeString}</Text>
        {alarm.label ? <Text style={styles.alarmLabel}>{alarm.label}</Text> : null}
      </View>
      <View style={[styles.toggle, alarm.isActive && styles.toggleActive]} />
    </View>
  );
}

export function AlarmList() {
  const alarms = useAlarmStore((s) => s.alarms);

  if (alarms.length === 0) {
    return (
      <View style={styles.emptyState}>
        <Text style={styles.emptyText}>Henüz alarm kurulmamış</Text>
        <Text style={styles.emptySubtext}>Sağ alt köşedeki + butonunu kullan</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={alarms}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <AlarmItem alarm={item} />}
      contentContainerStyle={styles.list}
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm,
  },
  alarmCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  },
  alarmTime: {
    fontFamily: typography.clockDisplay.fontFamily,
    fontSize: 48,
    fontWeight: typography.clockDisplay.fontWeight,
    lineHeight: 48,
    letterSpacing: typography.clockDisplay.letterSpacing,
    color: colors.textPrimary,
  },
  alarmLabel: {
    fontFamily: typography.bodySm.fontFamily,
    fontSize: typography.bodySm.fontSize,
    color: colors.textSecondary,
  },
  toggle: {
    width: 48,
    height: 28,
    borderRadius: rounded.pill,
    backgroundColor: colors.border,
  },
  toggleActive: {
    backgroundColor: colors.accent,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.sm,
  },
  emptyText: {
    fontFamily: typography.bodyMd.fontFamily,
    fontSize: typography.bodyMd.fontSize,
    color: colors.textSecondary,
  },
  emptySubtext: {
    fontFamily: typography.bodySm.fontFamily,
    fontSize: typography.bodySm.fontSize,
    color: colors.textMuted,
  },
});
