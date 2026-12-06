import { StyleSheet, View } from 'react-native';
import { LIGHT_LUX, type MissionProgress as Progress } from '@/modules/alarm-core';
import { useI18n } from '@/src/shared/i18n';
import { radius, spacing } from '@/src/shared/theme/tokens';
import { useTheme } from '@/src/shared/theme/useTheme';
import { Glyph } from '@/src/shared/components/Glyph';
import { Text } from '@/src/shared/components/Text';
import { missionColor } from '../missions';

export interface MissionProgressProps {
  progress: Progress & { type: 'step' | 'light' };
  /** Sensor missing, denied, or 60 s without progress. */
  stuck: boolean;
}

/**
 * 003 FR-013, DESIGN.md §1.3: the sensor mission block with one big number and a bar.
 * Step: "12 / 20". Light: the current lux against the target.
 */
export function MissionProgress({ progress, stuck }: MissionProgressProps) {
  const { t } = useI18n();
  const { colors } = useTheme();
  const step = progress.type === 'step';
  const lux = Math.round(progress.lux ?? 0);
  const bright = !step && progress.progress > 0;

  const big = step ? `${progress.progress} / ${progress.target}` : `${lux} / ${LIGHT_LUX}`;
  const fraction = step
    ? progress.progress / progress.target
    : Math.min(1, (progress.lux ?? 0) / LIGHT_LUX);
  const a11y = step
    ? t('ring.step.a11y', { done: progress.progress, steps: progress.target })
    : t('ring.light.a11y', { lux, target: LIGHT_LUX });

  let hint: string;
  if (!progress.sensorAvailable) hint = t('ring.sensorMissing');
  else if (step) hint = stuck ? t('ring.step.stalled') : t('ring.step.hint');
  else hint = bright ? t('ring.light.bright') : t('ring.light.hint');

  return (
    <View
      style={[styles.block, { backgroundColor: colors[missionColor(progress.type)] }]}
      testID={`mission-block-${progress.type}`}
    >
      <Glyph name={progress.type} color={colors.onMission} />
      <Text
        variant="numberXl"
        color="onMission"
        numberOfLines={1}
        adjustsFontSizeToFit
        accessibilityLabel={a11y}
        accessibilityLiveRegion="polite"
        testID="mission-number"
      >
        {big}
      </Text>
      <View style={[styles.track, { backgroundColor: colors.onMissionDim }]}>
        <View
          style={[
            styles.fill,
            { backgroundColor: colors.onMission, width: `${Math.round(fraction * 100)}%` },
          ]}
        />
      </View>
      <Text
        variant="label"
        color="onMission"
        accessibilityLiveRegion="polite"
        testID="mission-hint"
      >
        {hint}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    borderRadius: radius.block,
    padding: spacing[4],
    gap: spacing[3],
  },
  track: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
});
