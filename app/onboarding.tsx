import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlarmCore, type ReadinessFacts, type StepKey } from '@/modules/alarm-core';
import { useI18n } from '@/src/shared/i18n';
import { spacing } from '@/src/shared/theme/tokens';
import { useTheme } from '@/src/shared/theme/useTheme';
import { Button } from '@/src/shared/components/Button';
import { Text } from '@/src/shared/components/Text';
import {
  buildSteps,
  isStepSatisfied,
  type OnboardingMode,
} from '@/src/features/onboarding/buildSteps';
import { useOnboarding } from '@/src/features/onboarding/useOnboarding';
import { AutostartStep } from '@/src/features/onboarding/steps/AutostartStep';
import { PermissionStep } from '@/src/features/onboarding/steps/PermissionStep';
import { LogoMark } from '@/src/shared/components/LogoMark';
import { StepLayout } from '@/src/features/onboarding/steps/StepLayout';
import { TestStep } from '@/src/features/onboarding/steps/TestStep';
import { VolumeStep } from '@/src/features/onboarding/steps/VolumeStep';

/**
 * Onboarding host (002 US1, US5): one step per screen, steps computed once on entry from
 * the readiness facts, re-checked on return from system settings, skippable at any point.
 */
export default function Onboarding() {
  const { mode: modeParam } = useLocalSearchParams<{ mode?: string }>();
  const mode: OnboardingMode = modeParam === 'reopen' ? 'reopen' : 'first';
  const { t } = useI18n();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { progress, loaded, markStep, setStatus } = useOnboarding();

  const [facts, setFacts] = useState<ReadinessFacts | null>(null);
  const [steps, setSteps] = useState<StepKey[] | null>(null);
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);
  indexRef.current = index;

  // Compute the step list once, when both facts and progress are known.
  useEffect(() => {
    if (!loaded || steps) return;
    AlarmCore.getReadiness()
      .then((f) => {
        setFacts(f);
        setSteps(buildSteps(f, progress, mode));
      })
      .catch(() => {
        // Without facts, only the intro and the test make sense.
        setSteps(mode === 'first' ? ['intro', 'test'] : ['test']);
      });
  }, [loaded, steps, progress, mode]);

  const leave = useCallback(() => {
    if (router.canGoBack() && mode === 'reopen') router.back();
    else router.replace('/');
  }, [mode]);

  const finish = useCallback(async () => {
    if (mode === 'first') await setStatus('completed').catch(() => undefined);
    leave();
  }, [mode, setStatus, leave]);

  const advance = useCallback(
    async (key: StepKey, state: 'done' | 'skipped') => {
      await markStep(key, state).catch(() => undefined);
      if (!steps) return;
      if (indexRef.current + 1 >= steps.length) await finish();
      else setIndex(indexRef.current + 1);
    },
    [markStep, steps, finish],
  );

  const skipAll = async () => {
    if (mode === 'first') await setStatus('skipped').catch(() => undefined);
    leave();
  };

  // Back from a system screen: if the current step is now satisfied, move on (FR-017).
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active' || !steps) return;
      AlarmCore.getReadiness()
        .then((f) => {
          setFacts(f);
          const key = steps[indexRef.current];
          if (key && key !== 'autostart' && isStepSatisfied(key, f)) void advance(key, 'done');
        })
        .catch(() => undefined);
    });
    return () => sub.remove();
  }, [steps, advance]);

  if (!steps) return <View style={[styles.screen, { backgroundColor: colors.bg }]} />;
  const key = steps[index];
  if (!key) {
    // Nothing left to set up (reopen with everything fine).
    return (
      <View
        style={[styles.screen, { backgroundColor: colors.bg, paddingTop: insets.top + spacing[8] }]}
      >
        <StepLayout
          title={t('ready.ok')}
          body={t('onboarding.intro.body')}
          primary={{ label: t('onboarding.finish'), onPress: () => void finish() }}
        />
      </View>
    );
  }

  const done = () => void advance(key, 'done');
  const skip = () => void advance(key, 'skipped');

  let body;
  switch (key) {
    case 'intro':
      body = (
        <StepLayout
          mark={<LogoMark size={72} color={colors.ink} accent={colors.missionLight} />}
          title={t('onboarding.intro.title')}
          body={t('onboarding.intro.body')}
          primary={{ label: t('onboarding.intro.action'), onPress: done, testID: 'intro-start' }}
        />
      );
      break;
    case 'autostart':
      body = <AutostartStep family={facts?.autostart.family ?? null} onDone={done} onSkip={skip} />;
      break;
    case 'volume': {
      const max = facts?.volume.max ?? 0;
      const percent = max > 0 ? Math.round(((facts?.volume.level ?? 0) / max) * 100) : 0;
      body = <VolumeStep percent={percent} onDone={done} onSkip={skip} />;
      break;
    }
    case 'test':
      body = (
        <TestStep
          allSet={mode === 'reopen' && steps.length === 1}
          silent={(facts?.volume.level ?? 1) === 0}
          onFinish={(result) => void advance('test', result === 'done' ? 'done' : 'skipped')}
        />
      );
      break;
    default:
      body = <PermissionStep key={key} stepKey={key} onDone={done} onSkip={skip} />;
  }

  return (
    <View
      style={[
        styles.screen,
        {
          backgroundColor: colors.bg,
          paddingTop: insets.top + spacing[4],
          paddingBottom: insets.bottom + spacing[5],
        },
      ]}
    >
      <View style={styles.header}>
        <Text variant="label" color="inkDim" testID="step-progress">
          {t('onboarding.progress', { current: index + 1, total: steps.length })}
        </Text>
        <Button
          variant="quiet"
          label={t('onboarding.skipAll')}
          onPress={() => void skipAll()}
          testID="skip-all"
        />
      </View>
      <View style={styles.body} key={key}>
        {body}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: spacing[5],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing[6],
  },
  body: {
    flex: 1,
  },
});
