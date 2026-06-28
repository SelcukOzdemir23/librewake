import { useRef, useEffect, useCallback } from 'react';
import {
  View,
  Pressable,
  Animated,
  PanResponder,
  Vibration,
  StyleSheet,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import { Audio } from 'expo-av';

import { colors, spacing, typography, rounded } from '@/src/shared/theme/tokens';
import { Text } from '@/src/shared/components';
import { useAlarmStore, formatTime } from '@/src/features/alarm/store';

let RNAlarmModule: any = null;
try {
  RNAlarmModule = require('react-native-alarmageddon');
} catch {
  // not available
}

const SLIDE_THRESHOLD = 200;

export default function RingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ alarmId?: string }>();
  const alarms = useAlarmStore((s) => s.alarms);
  const alarm = alarms.find((a) => a.id === params.alarmId);

  const soundRef = useRef<Audio.Sound | null>(null);

  /* ── Alarm sesini çal + titreşim ───────────────────── */
  useEffect(() => {
    let isMounted = true;

    async function playAlarmSound() {
      try {
        const { sound } = await Audio.Sound.createAsync(
          require('@/assets/sounds/alarm_default.wav'),
          { shouldPlay: true, isLooping: true, volume: 1.0 },
        );
        if (isMounted) {
          soundRef.current = sound;
        }
      } catch {
        console.warn('Could not play alarm sound');
      }
    }

    playAlarmSound();
    Vibration.vibrate([0, 1000, 500, 1000, 500, 1000], true);

    return () => {
      isMounted = false;
      Vibration.cancel();
      if (soundRef.current) {
        soundRef.current.unloadAsync().catch(() => {});
        soundRef.current = null;
      }
    };
  }, []);

  /* ── Slide-to-dismiss ──────────────────────────────── */
  const slideX = useRef(new Animated.Value(0)).current;

  const dismissAlarm = useCallback(async () => {
    Vibration.cancel();

    if (soundRef.current) {
      try {
        await soundRef.current.stopAsync();
        await soundRef.current.unloadAsync();
      } catch {
        // ignore
      }
      soundRef.current = null;
    }

    if (RNAlarmModule && params.alarmId) {
      try {
        await RNAlarmModule.stopCurrentAlarm(params.alarmId);
      } catch {
        // ignore
      }
    }

    router.replace('/');
  }, [params.alarmId, router]);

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
    if (soundRef.current) {
      try {
        await soundRef.current.stopAsync();
        await soundRef.current.unloadAsync();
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

    router.replace('/');
  }, [params.alarmId, router]);

  const displayTime = alarm
    ? formatTime(alarm.hour, alarm.minute)
    : new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

  return (
    <View style={styles.container}>
      <StatusBar hidden />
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
                  transform: [
                    {
                      translateX: slideX.interpolate({
                        inputRange: [0, SLIDE_THRESHOLD],
                        outputRange: [0, SLIDE_THRESHOLD - 56],
                        extrapolate: 'clamp',
                      }),
                    },
                  ],
                },
              ]}
              {...panResponder.panHandlers}
            >
              <View style={styles.slideArrow} />
            </Animated.View>
            <View style={styles.slideFillContainer}>
              <Animated.View
                style={[
                  styles.slideFill,
                  {
                    width: slideX.interpolate({
                      inputRange: [0, SLIDE_THRESHOLD],
                      outputRange: ['0%', '100%'],
                      extrapolate: 'clamp',
                    }),
                  },
                ]}
              />
            </View>
          </View>
        </View>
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

        <Pressable onPress={() => console.log('Emergency — PIN coming soon')}>
          <Text variant="bodySm" color="textMuted" style={styles.emergencyLink}>
            Acil Durum
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.ink, paddingHorizontal: spacing.lg, paddingTop: 80, paddingBottom: 48 },
  topSection: { alignItems: 'center', paddingTop: spacing['2xl'] },
  clockText: { fontSize: typography.clockDisplay.fontSize, lineHeight: typography.clockDisplay.fontSize, textAlign: 'center' },
  labelText: { marginTop: spacing.sm, textAlign: 'center' },
  middleSection: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  slidePanel: { backgroundColor: colors.surfaceElevated, borderRadius: rounded.lg, padding: spacing.xl, width: '100%', alignItems: 'center' },
  slideTrack: { width: '100%', height: 56, backgroundColor: colors.surface, borderRadius: rounded.pill, justifyContent: 'center', position: 'relative', overflow: 'hidden' },
  slideThumb: { width: 56, height: 56, borderRadius: rounded.pill, backgroundColor: colors.accent, justifyContent: 'center', alignItems: 'center', zIndex: 2, position: 'absolute', left: 0 },
  slideArrow: { width: 0, height: 0, borderLeftWidth: 10, borderRightWidth: 10, borderTopWidth: 8, borderBottomWidth: 8, borderLeftColor: colors.ink, borderRightColor: 'transparent', borderTopColor: 'transparent', borderBottomColor: 'transparent', marginLeft: 4 },
  slideFillContainer: { position: 'absolute', left: 0, top: 0, bottom: 0, width: '100%' },
  slideFill: { height: '100%', backgroundColor: colors.accentSoft, borderRadius: rounded.pill },
  bottomSection: { alignItems: 'center', gap: spacing.md, paddingBottom: spacing.xl },
  snoozeButton: { height: 48, paddingHorizontal: spacing.xl, borderRadius: rounded.pill, borderWidth: 1, borderColor: colors.border, justifyContent: 'center', alignItems: 'center', minWidth: 120 },
  emergencyLink: { textDecorationLine: 'underline' },
});
