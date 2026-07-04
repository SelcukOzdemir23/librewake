import { View, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { colors, layout, rounded, spacing } from '@/src/shared/theme/tokens';
import { Text, Stack } from '@/src/shared/components';
import { useAlarmStore } from '@/src/features/alarm/store';
import { AlarmList } from '@/src/features/alarm/components/AlarmList';
import { useAlarmScheduler } from '@/src/features/alarm/hooks/useAlarmScheduler';
import '@/src/features/missions';

export default function IndexScreen() {
  useAlarmScheduler();
  const router = useRouter();
  const alarms = useAlarmStore((s) => s.alarms);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text variant="labelCaps" color="textMuted">ALARM</Text>
        <Text variant="clockDisplay" color="textPrimary">
          {new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>

      {alarms.length === 0 ? (
        <View style={styles.emptyState}>
          <Stack gap="md">
            <Text variant="bodyMd" color="textSecondary" style={styles.emptyText}>
              Henüz alarm yok.
            </Text>
            <Text variant="bodySm" color="textSecondary" style={styles.emptyText}>
              Aşağıdaki + butonuna dokun.
            </Text>
          </Stack>
        </View>
      ) : (
        <AlarmList />
      )}

      <Pressable
        style={({ pressed }) => [
          styles.fab,
          pressed && { backgroundColor: colors.accentPressed },
        ]}
        onPress={() => router.push('/alarm/create')}
        accessibilityLabel="Yeni alarm ekle"
        accessibilityRole="button"
      >
        <View style={styles.fabIcon}>
          <View style={styles.fabPlusH} />
          <View style={styles.fabPlusV} />
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.ink,
    paddingHorizontal: layout.edgePadding,
    paddingTop: 60,
  },
  header: {
    marginBottom: spacing.xl,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 80,
  },
  emptyText: {
    textAlign: 'center',
  },
  fab: {
    position: 'absolute',
    bottom: 32,
    right: layout.edgePadding,
    width: 56,
    height: 56,
    borderRadius: rounded.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabIcon: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabPlusH: {
    position: 'absolute',
    width: 20,
    height: 2.5,
    backgroundColor: colors.ink,
    borderRadius: 1,
  },
  fabPlusV: {
    position: 'absolute',
    width: 2.5,
    height: 20,
    backgroundColor: colors.ink,
    borderRadius: 1,
  },
});
