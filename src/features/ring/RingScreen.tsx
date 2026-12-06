import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlarmCore, AlarmCoreError, type RingState } from '@/modules/alarm-core';
import { useI18n } from '@/src/shared/i18n';
import { spacing } from '@/src/shared/theme/tokens';
import { ThemeProvider, useTheme } from '@/src/shared/theme/useTheme';
import { Button } from '@/src/shared/components/Button';
import { HoldButton } from '@/src/shared/components/HoldButton';
import { Text } from '@/src/shared/components/Text';
import { MathMission } from '@/src/features/missions/components/MathMission';
import { MissionProgress } from '@/src/features/missions/components/MissionProgress';
import { EmergencyPanel } from '@/src/features/emergency/EmergencyPanel';

function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/**
 * Ringing screen (DESIGN.md §5). Stop, snooze and mission completion run natively, so they
 * work even if this screen is slow to load.
 * - No mission: time, label, snooze while available, hold-to-stop.
 * - With a mission (003): the instruction, the mission block, snooze, and a quiet
 *   "Emergency stop" that asks for the PIN (005 FR-006, FR-007). Without a PIN, or once
 *   today's stop is used and the sensor is stuck, the mission becomes Math (FR-010).
 */
export function RingScreen() {
  const [ring, setRing] = useState<RingState | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    AlarmCore.getRingState()
      .then((state) => {
        if (active) setRing(state);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    const sub = AlarmCore.addRingStateListener((state) => setRing(state));
    return () => {
      active = false;
      sub.remove();
    };
  }, []);

  // Light mission: a dark screen keeps its own glow from lighting the sensor (spec Assumptions).
  const scheme = ring?.mission?.type === 'light' ? 'dark' : undefined;
  return (
    <ThemeProvider scheme={scheme}>
      <RingBody ring={ring} failed={failed} setFailed={setFailed} />
    </ThemeProvider>
  );
}

function RingBody({
  ring,
  failed,
  setFailed,
}: {
  ring: RingState | null;
  failed: boolean;
  setFailed: (failed: boolean) => void;
}) {
  const { t, formatTime } = useI18n();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const now = useNow();
  const [emergencyOpen, setEmergencyOpen] = useState(false);

  const run = (action: () => Promise<unknown>) => {
    setFailed(false);
    action().catch((error: unknown) => {
      // The alarm keeps ringing natively; say so plainly and let the user try again.
      if (error instanceof AlarmCoreError || error instanceof Error) setFailed(true);
    });
  };

  const snoozeMinutes = ring?.snoozeMinutes ?? null;
  const snooze =
    ring?.snoozeAvailable && snoozeMinutes != null ? (
      <Button
        variant={ring.mission ? 'quiet' : 'secondary'}
        label={t('ring.snooze', { minutes: snoozeMinutes })}
        onPress={() => run(() => AlarmCore.snooze())}
      />
    ) : null;
  const error = failed ? (
    <Text variant="body" color="danger" accessibilityLiveRegion="polite">
      {t('error.generic')}
    </Text>
  ) : null;

  const padding = {
    backgroundColor: colors.bg,
    paddingTop: insets.top + BANNER_SPACE,
    paddingBottom: insets.bottom + spacing[5],
  };

  const mission = ring?.mission ?? null;
  if (ring && mission) {
    const instruction =
      mission.type === 'math'
        ? t('ring.math.instruction')
        : mission.type === 'step'
          ? t('ring.step.instruction', { steps: mission.target })
          : t('ring.light.instruction');
    return (
      <ScrollView
        style={{ backgroundColor: colors.bg }}
        contentContainerStyle={[
          styles.missionContainer,
          padding,
          { paddingTop: insets.top + MISSION_BANNER_SPACE },
        ]}
      >
        <View style={styles.top}>
          <Text variant="timeL" accessibilityRole="header">
            {formatTime(now.getHours(), now.getMinutes())}
          </Text>
          {ring.label ? <Text variant="title">{ring.label}</Text> : null}
          <Text variant="sentenceM" testID="mission-instruction">
            {instruction}
          </Text>
        </View>

        {mission.fallback ? (
          <Text variant="body" color="inkDim" testID="mission-fallback">
            {t('ring.fallback')}
          </Text>
        ) : null}

        {emergencyOpen ? (
          <EmergencyPanel
            emergency={ring.emergency}
            onClose={() => setEmergencyOpen(false)}
            onError={() => setFailed(true)}
          />
        ) : mission.type === 'math' ? (
          <MathMission
            // A new key restarts the sums when the ring switches to the fallback.
            key={mission.fallback ? 'fallback' : 'math'}
            difficulty={mission.difficulty ?? 'medium'}
            count={mission.target}
            onError={() => setFailed(true)}
          />
        ) : (
          <MissionProgress
            progress={{ ...mission, type: mission.type }}
            stuck={mission.stuck === true}
          />
        )}

        <View style={styles.bottom}>
          {error}
          <View style={styles.quietRow}>
            {snooze}
            {emergencyOpen ? null : (
              <Button
                variant="quiet"
                testID="emergency-stop"
                label={t('ring.emergency')}
                onPress={() =>
                  ring.emergency === 'noPin'
                    ? run(() => AlarmCore.startMathFallback())
                    : setEmergencyOpen(true)
                }
              />
            )}
          </View>
        </View>
      </ScrollView>
    );
  }

  return (
    <View style={[styles.container, padding]}>
      <View style={styles.top}>
        <Text variant="timeXl" accessibilityRole="header">
          {formatTime(now.getHours(), now.getMinutes())}
        </Text>
        {ring?.label ? <Text variant="sentenceM">{ring.label}</Text> : null}
        {ring?.isTest ? (
          <Text variant="sentenceM" color="inkDim" testID="ring-test">
            {t('ring.test')}
          </Text>
        ) : null}
        {snooze ? <View style={styles.snooze}>{snooze}</View> : null}
      </View>

      <View style={styles.bottom}>
        {error}
        <HoldButton
          label={t('ring.stop.hint')}
          accessibilityLabel={t('ring.stop.a11y')}
          onComplete={() => run(() => AlarmCore.stopRinging())}
        />
      </View>
    </View>
  );
}

/**
 * Top space. The heads-up banner is dropped once this screen shows (Notifications.quietRing),
 * so only a little breathing room is left (design pass 2026-12-06).
 */
const BANNER_SPACE = 40;
/** Mission screens need the room for the pad. */
const MISSION_BANNER_SPACE = 16;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing[5],
    justifyContent: 'space-between',
  },
  missionContainer: {
    flexGrow: 1,
    paddingHorizontal: spacing[5],
    gap: spacing[5],
    justifyContent: 'space-between',
  },
  top: {
    gap: spacing[3],
  },
  snooze: {
    marginTop: spacing[7],
  },
  bottom: {
    gap: spacing[3],
  },
  // Snooze and the emergency stop share one quiet row (design review 2026-12-06).
  quietRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
