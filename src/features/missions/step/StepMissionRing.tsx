import { useState, useEffect, useRef } from 'react';
import { View, Animated, StyleSheet } from 'react-native';
import { Pedometer } from 'expo-sensors';
import { colors, spacing, rounded } from '@/src/shared/theme/tokens';
import { Text } from '@/src/shared/components';
import type { MissionRingProps } from '@/src/features/missions/engine';

export default function StepMissionRing({ config, onComplete }: MissionRingProps) {
  const target = (config.stepTarget as number) ?? 20;
  const [steps, setSteps] = useState(0);
  const [hasError, setHasError] = useState(false);
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const colorAnim = useRef(new Animated.Value(0)).current; // 0=accent, 1=success
  const prevStepsRef = useRef(0);
  const hasCompletedRef = useRef(false);

  const isComplete = steps >= target;

  /* ── 200ms color crossfade on success ─────────────── */
  useEffect(() => {
    if (isComplete && !hasCompletedRef.current) {
      hasCompletedRef.current = true;
      Animated.timing(colorAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: false,
      }).start(() => {
        setTimeout(() => onComplete(), 300);
      });
    }
  }, [isComplete, colorAnim, onComplete]);

  /* ── Counter color interpolation ───────────────────── */
  const counterColor = colorAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [colors.accent, colors.success],
  });

  /* ── Progress bar color interpolation ──────────────── */
  const progressColor = colorAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [colors.accent, colors.success],
  });

  /* ── Pedometer subscription ────────────────────────── */
  useEffect(() => {
    let subscription: { remove: () => void } | null = null;

    async function startPedometer() {
      const isAvailable = await Pedometer.isAvailableAsync();
      if (!isAvailable) {
        setHasError(true);
        return;
      }

      subscription = Pedometer.watchStepCount((result) => {
        setSteps((prev) => {
          const newSteps = result.steps;
          if (newSteps > prevStepsRef.current) {
            Animated.sequence([
              Animated.timing(scaleAnim, {
                toValue: 1.05,
                duration: 100,
                useNativeDriver: true,
                easing: (t) => t,
              }),
              Animated.timing(scaleAnim, {
                toValue: 1.0,
                duration: 100,
                useNativeDriver: true,
                easing: (t) => t,
              }),
            ]).start();
          }
          prevStepsRef.current = newSteps;
          return newSteps;
        });
      });
    }

    startPedometer();

    return () => {
      if (subscription) {
        subscription.remove();
      }
    };
  }, [scaleAnim]);

  if (hasError) {
    return (
      <View style={styles.container}>
        <View style={styles.centerContent}>
          <Text variant="h1" color="danger" style={{ marginBottom: spacing.md, textAlign: 'center' }}>
            Sensör Kullanılamıyor
          </Text>
          <Text variant="bodyMd" color="textSecondary" style={{ textAlign: 'center', marginBottom: spacing.lg }}>
            Acil Durum ile kapatın
          </Text>
          <View style={styles.errorIndicator} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.centerContent}>
        <Text variant="labelCaps" color="textMuted" style={{ marginBottom: spacing.xl }}>
          ADIM HEDEFİ
        </Text>

        <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
          <Animated.Text
            style={[
              styles.counterText,
              { color: counterColor, fontFamily: 'Space Grotesk', fontSize: 64, fontWeight: '700' },
            ]}
          >
            {Math.min(steps, target)}
          </Animated.Text>
        </Animated.View>

        <Text variant="h2" color="textSecondary" style={{ marginBottom: spacing.xs }}>
          / {target}
        </Text>

        <Text variant="bodySm" color="textMuted" style={{ marginTop: spacing.lg }}>
          {isComplete ? 'Hedefe ulaştın!' : 'Yürümeye devam et'}
        </Text>

        <View style={styles.progressContainer}>
          <Animated.View
            style={[
              styles.progressFill,
              {
                width: `${Math.min(100, (steps / target) * 100)}%`,
                backgroundColor: progressColor,
              },
            ]}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.ink,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  counterText: {
    textAlign: 'center',
  },
  progressContainer: {
    width: '80%',
    height: 4,
    backgroundColor: colors.surfaceElevated,
    borderRadius: 2,
    marginTop: spacing.xl,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  errorIndicator: {
    width: 48,
    height: 48,
    borderRadius: rounded.pill,
    backgroundColor: colors.danger,
    opacity: 0.3,
  },
});
