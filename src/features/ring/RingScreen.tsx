import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlarmCore, AlarmCoreError, type RingState } from '@/modules/alarm-core';
import { useI18n } from '@/src/shared/i18n';
import { spacing } from '@/src/shared/theme/tokens';
import { useTheme } from '@/src/shared/theme/useTheme';
import { Button } from '@/src/shared/components/Button';
import { HoldButton } from '@/src/shared/components/HoldButton';
import { Text } from '@/src/shared/components/Text';

function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/**
 * Ringing screen (DESIGN.md §5): current time, label, the instruction, hold-to-stop, and
 * snooze while it is available. Stop and snooze run natively, so they work even if this
 * screen is slow to load.
 */
export function RingScreen() {
  const { t, formatTime } = useI18n();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const now = useNow();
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

  const run = (action: () => Promise<unknown>) => {
    setFailed(false);
    action().catch((error: unknown) => {
      // The alarm keeps ringing natively; say so plainly and let the user try again.
      if (error instanceof AlarmCoreError || error instanceof Error) setFailed(true);
    });
  };

  const snoozeMinutes = ring?.snoozeMinutes ?? null;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.bg,
          // Leave room for the alarm notification banner Android may show on top.
          paddingTop: insets.top + BANNER_SPACE,
          paddingBottom: insets.bottom + spacing[5],
        },
      ]}
    >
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
        {ring?.snoozeAvailable && snoozeMinutes != null ? (
          <View style={styles.snooze}>
            <Button
              variant="secondary"
              label={t('ring.snooze', { minutes: snoozeMinutes })}
              onPress={() => run(() => AlarmCore.snooze())}
            />
          </View>
        ) : null}
      </View>

      <View style={styles.bottom}>
        {failed ? (
          <Text variant="body" color="danger" accessibilityLiveRegion="polite">
            {t('error.generic')}
          </Text>
        ) : null}
        <HoldButton
          label={t('ring.stop.hint')}
          accessibilityLabel={t('ring.stop.a11y')}
          onComplete={() => run(() => AlarmCore.stopRinging())}
        />
      </View>
    </View>
  );
}

/** Height of a heads-up notification, so it never covers the time. */
const BANNER_SPACE = 120;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing[5],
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
});
