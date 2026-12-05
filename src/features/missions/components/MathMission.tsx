import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AlarmCore, type MathDifficulty } from '@/modules/alarm-core';
import { useI18n } from '@/src/shared/i18n';
import { radius, spacing } from '@/src/shared/theme/tokens';
import { useTheme } from '@/src/shared/theme/useTheme';
import { Text } from '@/src/shared/components/Text';
import { nextQuestion, type Question } from '../math/questions';
import { MathPad, type PadKey } from './MathPad';

const MAX_DIGITS = 5;

export interface MathMissionProps {
  difficulty: MathDifficulty;
  count: number;
  /** A native call failed; the alarm keeps ringing natively. */
  onError: () => void;
}

/**
 * 003 US2: one problem at a time. A correct answer advances, a wrong one swaps the problem
 * without progress, the last one ends the ring natively. Key presses duck the sound.
 */
export function MathMission({ difficulty, count, onError }: MathMissionProps) {
  const { t } = useI18n();
  const { colors } = useTheme();
  const [question, setQuestion] = useState<Question>(() => nextQuestion(difficulty, null));
  const [answer, setAnswer] = useState('');
  const [done, setDone] = useState(0);
  const [wrong, setWrong] = useState(false);

  const check = () => {
    if (!answer) return;
    if (Number(answer) === question.answer) {
      const next = done + 1;
      setDone(next);
      setWrong(false);
      setAnswer('');
      if (next >= count) {
        AlarmCore.completeMission().catch(onError);
        return;
      }
    } else {
      setWrong(true);
      setAnswer('');
    }
    setQuestion(nextQuestion(difficulty, question));
  };

  const onKey = (key: PadKey) => {
    // Ducks the alarm for 10 s (FR-021); the ring goes on regardless.
    AlarmCore.reportMissionActivity().catch(onError);
    if (key === 'check') check();
    else if (key === 'delete') setAnswer((a) => a.slice(0, -1));
    else {
      setWrong(false);
      setAnswer((a) => (a.length < MAX_DIGITS ? a + key : a));
    }
  };

  return (
    <View style={styles.wrap}>
      <View
        style={[styles.block, { backgroundColor: colors.missionMath }]}
        testID="mission-block-math"
      >
        <Text
          variant="sentenceM"
          color="onMission"
          accessibilityLiveRegion="polite"
          accessibilityLabel={t('ring.math.progress.a11y', { done, count })}
        >
          {t('ring.math.progress', { done, count })}
        </Text>
        <Text
          variant="timeXl"
          color="onMission"
          align="center"
          numberOfLines={1}
          adjustsFontSizeToFit
          accessibilityLabel={t('ring.math.problem.a11y', { problem: question.text })}
          testID="math-problem"
        >
          {question.text}
        </Text>
        <View style={[styles.answer, { borderColor: colors.onMission }]}>
          <Text
            variant="timeL"
            color="onMission"
            align="center"
            accessibilityLabel={t('ring.math.answer.a11y', { value: answer || '–' })}
            testID="math-answer"
          >
            {answer || ' '}
          </Text>
        </View>
        <Text variant="label" color="onMissionDim" align="center" accessibilityLiveRegion="polite">
          {wrong ? t('ring.math.wrong') : ' '}
        </Text>
      </View>
      <MathPad onKey={onKey} canCheck={answer.length > 0} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing[3] },
  block: {
    borderRadius: radius.block,
    padding: spacing[4],
    gap: spacing[2],
  },
  answer: {
    borderBottomWidth: 2,
    alignSelf: 'center',
    minWidth: 140,
    paddingBottom: spacing[1],
  },
});
