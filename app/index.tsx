import { useRef, useEffect, useState } from 'react';
import { View, StyleSheet, Pressable, Animated, SafeAreaView } from 'react-native';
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

  /* ── FAB pulse animasyonu ──────────────────────────── */
  const fabPulse = useRef(new Animated.Value(1)).current;
  const [hasNoAlarms] = useState(alarms.length === 0);

  useEffect(() => {
    if (hasNoAlarms) {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(fabPulse, { toValue: 0.85, duration: 1000, useNativeDriver: true }),
          Animated.timing(fabPulse, { toValue: 1, duration: 1000, useNativeDriver: true }),
        ]),
      );
      pulse.start();
      return () => pulse.stop();
    }
  }, [hasNoAlarms, fabPulse]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header with settings button */}
        <View style={styles.header}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text variant="labelCaps" color="textMuted">ALARM</Text>
            <Pressable onPress={() => router.push('/settings')}>
              <Text variant="bodySm" color="textSecondary">Ayarlar</Text>
            </Pressable>
          </View>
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

        {/* FAB */}
        <Animated.View style={{ transform: [{ scale: fabPulse }] }}>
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
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.ink,
  },
  container: {
    flex: 1,
    paddingHorizontal: layout.edgePadding,
  },
  header: {
    paddingTop: spacing.lg,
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
