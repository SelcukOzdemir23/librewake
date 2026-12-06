import { useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { AlarmCore, MAX_LABEL_LENGTH, type Alarm, type Mission } from '@/modules/alarm-core';
import { useI18n } from '@/src/shared/i18n';
import { fonts, radius, spacing, touchTarget, typography } from '@/src/shared/theme/tokens';
import { useTheme } from '@/src/shared/theme/useTheme';
import { BottomSheet } from '@/src/shared/components/BottomSheet';
import { DayPicker } from '@/src/shared/components/DayPicker';
import { Sentence } from '@/src/shared/components/Sentence';
import { SnoozeStepper } from '@/src/shared/components/Stepper';
import { Text } from '@/src/shared/components/Text';
import { TimePicker } from '@/src/shared/components/TimePicker';
import { MissionPicker } from '@/src/features/missions/components/MissionPicker';
import { PinSetup } from '@/src/features/emergency/PinSetup';
import { describeMissionSlot } from '@/src/features/missions/missions';
import { describeDays, describeSnooze } from '../describe';
import { CheckPicker } from './CheckPicker';
import { SoundPicker } from '@/src/features/sounds/SoundPicker';
import { describeSoundSlot, useOwnSounds } from '@/src/features/sounds/sounds';

type SheetName = 'time' | 'days' | 'sound' | 'snooze' | 'mission' | 'check' | 'label' | null;

export interface EditorSentenceProps {
  alarm: Alarm;
  onChange: (next: Alarm) => void;
}

/**
 * The alarm as one sentence whose parts open focused pickers (FR-022, FR-023):
 * "Hafta içi 07:00'de çal, 5 dk ertelenebilir, ışığı açınca sus. Etiket ekle"
 */
export function EditorSentence({ alarm, onChange }: EditorSentenceProps) {
  const i18n = useI18n();
  const { t, formatTime, sentence, timeParams } = i18n;
  const { colors } = useTheme();
  const [sheet, setSheet] = useState<SheetName>(null);
  /** 005 FR-002: the mission when the picker opened, restored if the PIN step is left. */
  const missionAtOpen = useRef<Mission>(alarm.mission);
  const [pinStep, setPinStep] = useState(false);

  const openMission = () => {
    missionAtOpen.current = alarm.mission;
    setPinStep(false);
    setSheet('mission');
  };

  const closeMission = async () => {
    if (pinStep) {
      // Leaving the PIN step: the mission stays as it was (FR-002).
      onChange({ ...alarm, mission: missionAtOpen.current });
      setPinStep(false);
      setSheet(null);
      return;
    }
    const chosen = alarm.mission.type !== 'none';
    const has = chosen ? await AlarmCore.hasEmergencyPin().catch(() => false) : true;
    if (!has) {
      setPinStep(true);
      return;
    }
    setSheet(null);
  };

  const time = formatTime(alarm.hour, alarm.minute);
  const days = describeDays(i18n, alarm.repeatDays);
  const snooze = describeSnooze(i18n, alarm.snoozeMinutes);
  const mission = describeMissionSlot(i18n, alarm.mission);
  const [ownSounds, reloadOwnSounds] = useOwnSounds();
  const sound = describeSoundSlot(i18n, alarm.sound, alarm.vibrate, ownSounds);
  const check =
    alarm.awakeCheckMinutes == null
      ? t('editor.check.off')
      : t('editor.check.on', { minutes: alarm.awakeCheckMinutes });
  const label = alarm.label
    ? t('editor.label.value', { label: alarm.label })
    : t('editor.label.empty');
  const labelValue = alarm.label || t('editor.label.none');

  return (
    <View>
      <Sentence
        testID="editor-sentence"
        segments={sentence('editor.sentence', timeParams(alarm.hour, alarm.minute))}
        slots={{
          time: {
            text: time,
            a11yLabel: t('editor.slot.time.a11y', { value: time }),
            onPress: () => setSheet('time'),
          },
          days: {
            text: days,
            a11yLabel: t('editor.slot.days.a11y', { value: days }),
            onPress: () => setSheet('days'),
          },
          sound: {
            text: sound,
            a11yLabel: t('editor.slot.sound.a11y', { value: sound }),
            onPress: () => setSheet('sound'),
          },
          snooze: {
            text: snooze,
            a11yLabel: t('editor.slot.snooze.a11y', { value: snooze }),
            onPress: () => setSheet('snooze'),
          },
          mission: {
            text: mission,
            a11yLabel: t('editor.slot.mission.a11y', { value: mission }),
            onPress: openMission,
          },
          check: {
            text: check,
            a11yLabel: t('editor.slot.check.a11y', { value: check }),
            onPress: () => setSheet('check'),
          },
          label: {
            text: label,
            a11yLabel: t('editor.slot.label.a11y', { value: labelValue }),
            onPress: () => setSheet('label'),
          },
        }}
      />
      <Text variant="caption" color="inkDim" style={styles.hint}>
        {t('editor.hint')}
      </Text>

      <BottomSheet
        visible={sheet === 'time'}
        title={t('sheet.time.title')}
        doneLabel={t('sheet.done')}
        onClose={() => setSheet(null)}
      >
        <TimePicker
          hour={alarm.hour}
          minute={alarm.minute}
          uses24h={i18n.uses24h}
          onChange={(hour, minute) => onChange({ ...alarm, hour, minute })}
          labels={{
            hour: t('sheet.time.hour'),
            minute: t('sheet.time.minute'),
            period: t('sheet.time.period'),
            am: t('time.am'),
            pm: t('time.pm'),
          }}
        />
      </BottomSheet>

      <BottomSheet
        visible={sheet === 'days'}
        title={t('sheet.days.title')}
        doneLabel={t('sheet.done')}
        onClose={() => setSheet(null)}
      >
        <DayPicker
          value={alarm.repeatDays}
          onChange={(repeatDays) => onChange({ ...alarm, repeatDays })}
        />
      </BottomSheet>

      <BottomSheet
        visible={sheet === 'sound'}
        title={t('sheet.sound.title')}
        doneLabel={t('sheet.done')}
        onClose={() => setSheet(null)}
      >
        <SoundPicker
          sound={alarm.sound}
          vibrate={alarm.vibrate}
          ownSounds={ownSounds}
          onChange={(next) => onChange({ ...alarm, ...next })}
          onOwnSoundsChange={reloadOwnSounds}
        />
      </BottomSheet>

      <BottomSheet
        visible={sheet === 'snooze'}
        title={t('sheet.snooze.title')}
        doneLabel={t('sheet.done')}
        onClose={() => setSheet(null)}
      >
        <SnoozeStepper
          value={alarm.snoozeMinutes}
          onChange={(snoozeMinutes) => onChange({ ...alarm, snoozeMinutes })}
        />
      </BottomSheet>

      <BottomSheet
        visible={sheet === 'mission'}
        title={t(pinStep ? 'pin.title.new' : 'sheet.mission.title')}
        doneLabel={t(pinStep ? 'pin.cancel' : 'sheet.done')}
        doneVariant={pinStep ? 'quiet' : 'primary'}
        onClose={() => void closeMission()}
      >
        {pinStep ? (
          <PinSetup
            mode="new"
            onDone={() => {
              setPinStep(false);
              setSheet(null);
            }}
            onCancel={() => void closeMission()}
            showCancel={false}
            showTitle={false}
          />
        ) : (
          <MissionPicker
            value={alarm.mission}
            onChange={(m) => onChange({ ...alarm, mission: m })}
          />
        )}
      </BottomSheet>

      <BottomSheet
        visible={sheet === 'check'}
        title={t('sheet.check.title')}
        doneLabel={t('sheet.done')}
        onClose={() => setSheet(null)}
      >
        <CheckPicker
          value={alarm.awakeCheckMinutes}
          onChange={(awakeCheckMinutes) => onChange({ ...alarm, awakeCheckMinutes })}
        />
      </BottomSheet>

      <BottomSheet
        visible={sheet === 'label'}
        title={t('sheet.label.title')}
        doneLabel={t('sheet.done')}
        onClose={() => setSheet(null)}
      >
        <TextInput
          testID="label-input"
          value={alarm.label}
          onChangeText={(text) => onChange({ ...alarm, label: text.slice(0, MAX_LABEL_LENGTH) })}
          maxLength={MAX_LABEL_LENGTH}
          accessibilityLabel={t('sheet.label.title')}
          accessibilityHint={t('sheet.label.hint')}
          autoFocus
          returnKeyType="done"
          onSubmitEditing={() => setSheet(null)}
          selectionColor={colors.ink}
          style={[
            styles.input,
            { backgroundColor: colors.bg, color: colors.ink, borderColor: colors.line },
          ]}
        />
        <View style={styles.inputMeta}>
          <Text variant="caption" color="inkDim" style={styles.hint}>
            {t('sheet.label.hint')}
          </Text>
          <Text variant="caption" color="inkDim">
            {t('sheet.label.counter', { count: alarm.label.length })}
          </Text>
        </View>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: touchTarget + spacing[2],
    borderWidth: 1,
    borderRadius: radius.input,
    paddingHorizontal: spacing[4],
    fontFamily: fonts.regular,
    fontSize: typography.body.fontSize,
  },
  inputMeta: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  hint: {
    flex: 1,
    marginTop: spacing[4],
  },
});
