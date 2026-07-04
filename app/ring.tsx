import { useRef, useEffect, useCallback, useState } from 'react';
import {
  View,
  Pressable,
  Animated,
  PanResponder,
  Vibration,
  SafeAreaView,
  StyleSheet,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import { createAudioPlayer } from 'expo-audio';

import { colors, spacing, typography, rounded } from '@/src/shared/theme/tokens';
import { Text, AntiHalfAwake, EmergencyPinModal } from '@/src/shared/components';
import { useAlarmStore, formatTime } from '@/src/features/alarm/store';
import { useSettingsStore } from '@/src/features/settings/store';
import { missionRegistry } from '@/src/features/missions/engine';
import '@/src/features/missions/math';

let RNAlarmModule: any = null;
try {
  RNAlarmModule = require('react-native-alarmageddon');
} catch {
  // not available
}

const SLIDE_THRESHOLD = 200;

type Phase = 'ringing' | 'mission' | 'antihalfawake';

export default function RingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ alarmId?: string }>();
  const alarms = useAlarmStore((s) => s.alarms);
  const alarm = alarms.find((a) => a.id === params.alarmId);
  const selectedSound = useSettingsStore((s) => s.selectedSound);

  const playerRef = useRef<ReturnType<typeof createAudioPlayer> | null>(null);
  const mountedRef = useRef(true);

  const [phase, setPhase] = useState<Phase>('ringing');
  const [emergencyVisible, setEmergencyVisible] = useState(false);

  const hasMission = alarm && alarm.missionType !== 'none';
  const mission = hasMission ? missionRegistry.get(alarm.missionType) : null;

  useEffect(() => {
    return () => { mountedRef.current = false; };
  }, []);

  /* ── Alarm sesini çal + titreşim (seçili sesi kullan) ── */
  useEffect(() => {
    try {
      const soundFile = selectedSound === 'gentle_alarm.wav'
        ? require('@/assets/sounds/gentle_alarm.wav')
        : require('@/assets/sounds/alarm_default.wav');

      const player = createAudioPlayer(soundFile);
      player.loop = true;
      player.volume = 1.0;
      player.play();
      playerRef.current = player;
    } catch {
      console.warn('Could not play alarm sound');
    }

    Vibration.vibrate([0, 1000, 500, 1000, 500, 1000], true);

    return () => {
      Vibration.cancel();
      if (playerRef.current) {
        try {
          playerRef.current.pause();
          playerRef.current.remove();
        } catch {
          // ignore
        }
        playerRef.current = null;
      }
    };
  }, [selectedSound]);

  /* ── Alarmı durdurma ──────────────────────────────────── */
  const stopEverything = useCallback(async () => {
    Vibration.cancel();
    if (playerRef.current) {
      try {
        playerRef.current.pause();
        playerRef.current.remove();
      } catch {
        // ignore
      }
      playerRef.current = null;
    }
    if (RNAlarmModule && params.alarmId) {
      try {
        await RNAlarmModule.stopCurrentAlarm(params.alarmId);
      } catch {
        // ignore
      }
    }
  }, [params.alarmId]);

  /* ── Mission complete → Anti-Half-Awake ─────────────── */
  const onMissionComplete = useCallback(async () => {
    await stopEverything();
    if (mountedRef.current) {
      setPhase('antihalfawake');
    }
  }, [stopEverything]);

  /* ── Anti-Half-Awake complete → ana ekran ──────────── */
  const onAntiHalfAwakeComplete = useCallback(() => {
    if (mountedRef.current) {
      router.replace('/');
    }
  }, [router]);

  /* ── Emergency success → ana ekran ─────────────────── */
  const onEmergencySuccess = useCallback(async () => {
    setEmergencyVisible(false);
    await stopEverything();
    if (mountedRef.current) {
      router.replace('/');
    }
  }, [stopEverything, router]);

  /* ── Slide-to-dismiss ───────────────────────────────── */
  const slideX = useRef(new Animated.Value(0)).current;

  const dismissAlarm = useCallback(async () => {
    await stopEverything();
    if (mountedRef.current) {
      router.replace('/');
    }
  }, [stopEverything, router]);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gs) =>
        Math.abs(gs.dx) > 10 && Math.abs(gs.dx) > Math.abs(gs.dy),
      onPanResponderMove: (_, gs) => {
        slideX.setValue(Math.max(0, Math.min(gs.dx, SLIDE_THRESHOLD + 20)));
      },
      onPanResponderRelease: (_, gs) => {
        if (gs.dx >= SLIDE_THRESHOLD) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          dismissAlarm();
        } else {
          Animated.timing(slideX, { toValue: 0, duration: 200, useNativeDriver: true }).start();
        }
      },
    }),
  ).current;

  const snoozeAlarm = useCallback(async () => {
    Vibration.cancel();
    if (playerRef.current) {
      try {
        playerRef.current.pause();
        playerRef.current.remove();
      } catch {
        // ignore
      }
    }
    if (RNAlarmModule && params.alarmId) {
      try {
        await RNAlarmModule.snoozeCurrentAlarm(params.alarmId, 5);
      } catch {
        // ignore
      }
    }
    if (mountedRef.current) {
      router.replace('/');
    }
  }, [params.alarmId, router]);

  const displayTime = alarm
    ? formatTime(alarm.hour, alarm.minute)
    : new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

  /* ── Anti-Half-Awake fazı ────────────────────────────── */
  if (phase === 'antihalfawake') {
    return (
      <SafeAreaView style={styles.fullScreen}>
        <StatusBar hidden />
        <AntiHalfAwake duration={15} onComplete={onAntiHalfAwakeComplete} />
      </SafeAreaView>
    );
  }

  /* ── Mission aktif → göster ──────────────────────────── */
  if (phase === 'mission' && mission) {
    return (
      <SafeAreaView style={styles.fullScreen}>
        <StatusBar hidden />
        <mission.RingComponent
          config={alarm?.missionConfig ?? { difficulty: 'medium' }}
          onComplete={onMissionComplete}
          onSnooze={snoozeAlarm}
        />
      </SafeAreaView>
    );
  }

  /* ── Ringing fazı ────────────────────────────────────── */
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar hidden />
      <EmergencyPinModal
        visible={emergencyVisible}
        onClose={() => setEmergencyVisible(false)}
        onSuccess={onEmergencySuccess}
      />

      <View style={styles.topSection}>
        <Text variant="clockDisplay" color="textPrimary" style={styles.clockText}>
          {displayTime}
        </Text>
        {alarm?.label ? (
          <Text variant="h2" color="textSecondary" style={styles.labelText}>
            {alarm.label}
          </Text>
        ) : null}
      </View>

      <View style={styles.middleSection}>
        <View style={styles.slidePanel}>
          <Text variant="labelCaps" color="textMuted" style={{ marginBottom: spacing.md }}>
            KAPATMAK İÇİN KAYDIR
          </Text>
          <View style={styles.slideTrack}>
            <Animated.View
              style={[
                styles.slideThumb,
                {
                  transform: [{
                    translateX: slideX.interpolate({
                      inputRange: [0, SLIDE_THRESHOLD],
                      outputRange: [0, SLIDE_THRESHOLD - 56],
                      extrapolate: 'clamp',
                    }),
                  }],
                },
              ]}
              {...panResponder.panHandlers}
            >
              <View style={styles.slideArrow} />
            </Animated.View>
            <View style={styles.slideFillContainer}>
              <Animated.View
                style={[styles.slideFill, {
                  width: slideX.interpolate({
                    inputRange: [0, SLIDE_THRESHOLD],
                    outputRange: ['0%', '100%'],
                    extrapolate: 'clamp',
                  }),
                }]}
              />
            </View>
          </View>
        </View>

        {hasMission && (
          <Pressable
            onPress={() => setPhase('mission')}
            style={({ pressed }) => [
              styles.missionButton,
              pressed && { backgroundColor: colors.accentPressed },
            ]}
          >
            <Text variant="bodyMd" color="ink" style={{ fontWeight: '600' }}>
              Göreve Geç
            </Text>
            <Text variant="bodySm" color="ink" style={{ opacity: 0.7 }}>
              {mission?.description ?? ''}
            </Text>
          </Pressable>
        )}
      </View>

      <View style={styles.bottomSection}>
        <Pressable
          onPress={snoozeAlarm}
          style={({ pressed }) => [
            styles.snoozeButton,
            pressed && { borderColor: colors.borderStrong },
          ]}
        >
          <Text variant="bodySm" color="textSecondary">Ertele</Text>
        </Pressable>

        <Pressable onPress={() => setEmergencyVisible(true)}>
          <Text variant="bodySm" color="textMuted" style={styles.emergencyLink}>
            Acil Durum
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fullScreen: { flex: 1, backgroundColor: colors.ink },
  container: { flex: 1, backgroundColor: colors.ink, paddingHorizontal: spacing.lg, paddingTop: 80, paddingBottom: 48 },
  topSection: { alignItems: 'center', paddingTop: spacing['2xl'] },
  clockText: { fontSize: typography.clockDisplay.fontSize, lineHeight: typography.clockDisplay.fontSize, textAlign: 'center' },
  labelText: { marginTop: spacing.sm, textAlign: 'center' },
  middleSection: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: spacing.lg },
  slidePanel: { backgroundColor: colors.surfaceElevated, borderRadius: rounded.lg, padding: spacing.xl, width: '100%', alignItems: 'center' },
  slideTrack: { width: '100%', height: 56, backgroundColor: colors.surface, borderRadius: rounded.pill, justifyContent: 'center', position: 'relative', overflow: 'hidden' },
  slideThumb: { width: 56, height: 56, borderRadius: rounded.pill, backgroundColor: colors.accent, justifyContent: 'center', alignItems: 'center', zIndex: 2, position: 'absolute', left: 0 },
  slideArrow: { width: 0, height: 0, borderLeftWidth: 10, borderRightWidth: 10, borderTopWidth: 8, borderBottomWidth: 8, borderLeftColor: colors.ink, borderRightColor: 'transparent', borderTopColor: 'transparent', borderBottomColor: 'transparent', marginLeft: 4 },
  slideFillContainer: { position: 'absolute', left: 0, top: 0, bottom: 0, width: '100%' },
  slideFill: { height: '100%', backgroundColor: colors.accentSoft, borderRadius: rounded.pill },
  missionButton: { backgroundColor: colors.accent, paddingVertical: spacing.md, paddingHorizontal: spacing.xl, borderRadius: rounded.pill, alignItems: 'center', minWidth: 200 },
  bottomSection: { alignItems: 'center', gap: spacing.md, paddingBottom: spacing.xl },
  snoozeButton: { height: 48, paddingHorizontal: spacing.xl, borderRadius: rounded.pill, borderWidth: 1, borderColor: colors.border, justifyContent: 'center', alignItems: 'center', minWidth: 120 },
  emergencyLink: { textDecorationLine: 'underline' },
});
