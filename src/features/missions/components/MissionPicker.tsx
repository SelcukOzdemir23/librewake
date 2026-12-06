import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  AlarmCore,
  MATH_COUNT_MAX,
  MATH_COUNT_MIN,
  STEPS_MAX,
  STEPS_MIN,
  STEPS_STEP,
  type Mission,
  type MissionSupport,
  type MissionType,
} from '@/modules/alarm-core';
import { useI18n } from '@/src/shared/i18n';
import { radius, spacing, touchTarget } from '@/src/shared/theme/tokens';
import { useTheme } from '@/src/shared/theme/useTheme';
import { Button } from '@/src/shared/components/Button';
import { Choice } from '@/src/shared/components/Choice';
import { Glyph } from '@/src/shared/components/Glyph';
import { StepButton } from '@/src/shared/components/Stepper';
import { Text } from '@/src/shared/components/Text';
import { PinSetup } from '@/src/features/emergency/PinSetup';
import { hasActivity, requestActivity } from '../activity';
import {
  DIFFICULTIES,
  DIFFICULTY_EXAMPLE,
  MISSION_TYPES,
  defaultMission,
  missionColor,
  missionGlyph,
} from '../missions';

export interface MissionPickerProps {
  value: Mission;
  onChange: (mission: Mission) => void;
}

/** FR-005: until the phone answers, offer only what needs no sensor. */
function useMissionSupport(): MissionSupport | null {
  const [support, setSupport] = useState<MissionSupport | null>(null);
  useEffect(() => {
    let active = true;
    AlarmCore.getMissionSupport()
      .then((s) => {
        if (active) setSupport(s);
      })
      .catch(() => {
        // Unknown support: sensor missions stay hidden rather than fail at ring time.
        if (active) setSupport({ light: false, step: false });
      });
    return () => {
      active = false;
    };
  }, []);
  return support;
}

function Row({
  type,
  selected,
  onPress,
}: {
  type: MissionType;
  selected: boolean;
  onPress: () => void;
}) {
  const { t } = useI18n();
  const { colors } = useTheme();
  const name = t(`mission.name.${type}`);
  const desc = t(`mission.desc.${type}`);
  return (
    <Pressable
      testID={`mission-${type}`}
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${name}. ${desc}`}
      style={[
        styles.row,
        { borderColor: selected ? colors.ink : colors.line },
        selected && styles.rowSelected,
      ]}
    >
      <View
        style={[
          styles.swatch,
          type === 'none'
            ? { borderColor: colors.line, borderWidth: 1 }
            : { backgroundColor: colors[missionColor(type)] },
        ]}
      >
        {type !== 'none' ? <Glyph name={missionGlyph(type)} color={colors.onMission} /> : null}
      </View>
      <View style={styles.rowText}>
        <Text variant="title">{name}</Text>
        <Text variant="caption" color="inkDim">
          {desc}
        </Text>
      </View>
    </Pressable>
  );
}

function NumberStepper({
  label,
  valueText,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  valueText: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  const { t } = useI18n();
  const clamp = (v: number) => Math.min(max, Math.max(min, v));
  return (
    <View style={styles.setting}>
      <Text variant="label" color="inkDim">
        {label}
      </Text>
      <View
        style={styles.stepper}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ text: valueText }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) =>
          onChange(clamp(value + (e.nativeEvent.actionName === 'increment' ? step : -step)))
        }
      >
        <StepButton
          sign="−"
          label={t('sheet.mission.fewer')}
          disabled={value <= min}
          onPress={() => onChange(clamp(value - step))}
        />
        <Text variant="timeL" align="center" style={styles.stepValue}>
          {valueText}
        </Text>
        <StepButton
          sign="+"
          label={t('sheet.mission.more')}
          disabled={value >= max}
          onPress={() => onChange(clamp(value + step))}
        />
      </View>
    </View>
  );
}

/**
 * FR-004..006: None, Light, Math, Step with a one-line explanation each, plus the chosen
 * mission's settings. Choosing Step asks for the activity permission first.
 */
export function MissionPicker({ value, onChange }: MissionPickerProps) {
  const { t } = useI18n();
  const support = useMissionSupport();
  const [hasPin, setHasPin] = useState<boolean | null>(null);
  /** 005 FR-002: the mission waiting for the PIN step; 'change' is the reset (FR-003). */
  const [pinFor, setPinFor] = useState<MissionType | 'change' | null>(null);

  useEffect(() => {
    let active = true;
    AlarmCore.hasEmergencyPin()
      .then((has) => {
        if (active) setHasPin(has);
      })
      .catch(() => {
        // Unknown: ask for a PIN with the first mission rather than skip it.
        if (active) setHasPin(false);
      });
    return () => {
      active = false;
    };
  }, []);
  const [askActivity, setAskActivity] = useState(false);
  const [denied, setDenied] = useState(false);

  const offered = MISSION_TYPES.filter((type) => {
    if (type === 'light') return support?.light === true;
    if (type === 'step') return support?.step === true;
    return true;
  });

  const choose = async (type: MissionType) => {
    setDenied(false);
    if (type === value.type) return;
    if (type !== 'none' && hasPin !== true) {
      setAskActivity(false);
      setPinFor(type);
      return;
    }
    await apply(type);
  };

  const apply = async (type: MissionType) => {
    if (type === 'step' && !(await hasActivity())) {
      setAskActivity(true);
      return;
    }
    setAskActivity(false);
    onChange(defaultMission(type));
  };

  const allowActivity = async () => {
    const result = await requestActivity();
    setAskActivity(false);
    if (result === 'granted') {
      onChange(defaultMission('step'));
    } else {
      setDenied(true);
    }
  };

  if (pinFor != null) {
    return (
      <PinSetup
        mode={pinFor === 'change' ? 'change' : 'new'}
        onCancel={() => setPinFor(null)}
        onDone={() => {
          const type = pinFor;
          setHasPin(true);
          setPinFor(null);
          if (type !== 'change') void apply(type);
        }}
      />
    );
  }

  return (
    <View style={styles.wrap} accessibilityRole="radiogroup">
      {offered.map((type) => (
        <Row
          key={type}
          type={type}
          selected={value.type === type}
          onPress={() => void choose(type)}
        />
      ))}

      {askActivity ? (
        <View style={styles.setting} testID="activity-ask">
          <Text variant="body">{t('mission.activity.why')}</Text>
          <Button label={t('mission.activity.allow')} onPress={() => void allowActivity()} />
        </View>
      ) : null}
      {denied ? (
        <Text
          variant="body"
          color="danger"
          accessibilityLiveRegion="polite"
          testID="activity-denied"
        >
          {t('mission.activity.denied')}
        </Text>
      ) : null}

      {value.type === 'math' ? (
        <>
          <View style={styles.setting}>
            <Text variant="label" color="inkDim">
              {t('sheet.mission.difficulty')}
            </Text>
            <View style={styles.choices}>
              {DIFFICULTIES.map((d) => (
                <Choice
                  key={d}
                  testID={`difficulty-${d}`}
                  label={t(`mission.difficulty.${d}`)}
                  selected={value.difficulty === d}
                  onPress={() => onChange({ ...value, difficulty: d })}
                />
              ))}
            </View>
            <Text variant="caption" color="inkDim">
              {t('sheet.mission.example', { example: DIFFICULTY_EXAMPLE[value.difficulty] })}
            </Text>
          </View>
          <NumberStepper
            label={t('sheet.mission.count')}
            valueText={t('sheet.mission.countValue', { count: value.count })}
            value={value.count}
            min={MATH_COUNT_MIN}
            max={MATH_COUNT_MAX}
            step={1}
            onChange={(count) => onChange({ ...value, count })}
          />
        </>
      ) : null}

      {value.type === 'step' ? (
        <NumberStepper
          label={t('sheet.mission.steps')}
          valueText={t('sheet.mission.stepsValue', { steps: value.steps })}
          value={value.steps}
          min={STEPS_MIN}
          max={STEPS_MAX}
          step={STEPS_STEP}
          onChange={(steps) => onChange({ ...value, steps })}
        />
      ) : null}
      {hasPin && pinFor == null ? (
        <Button
          variant="quiet"
          label={t('pin.change')}
          onPress={() => setPinFor('change')}
          testID="pin-change"
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing[3] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    minHeight: touchTarget + spacing[3],
    borderWidth: 1,
    borderRadius: radius.block,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
  },
  rowSelected: { borderWidth: 2 },
  rowText: { flex: 1, gap: spacing[1] },
  swatch: {
    width: 40,
    height: 40,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setting: { gap: spacing[2], marginTop: spacing[2] },
  choices: { flexDirection: 'row', gap: spacing[2] },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  stepValue: { flex: 1 },
});
