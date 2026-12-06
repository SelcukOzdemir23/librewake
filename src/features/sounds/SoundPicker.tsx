import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import {
  AlarmCore,
  AlarmCoreError,
  BUNDLED_SOUNDS,
  OWN_SOUND_PREFIX,
  type OwnSound,
} from '@/modules/alarm-core';
import { useI18n, type MessageKey } from '@/src/shared/i18n';
import { radius, spacing, touchTarget } from '@/src/shared/theme/tokens';
import { useTheme } from '@/src/shared/theme/useTheme';
import { Button } from '@/src/shared/components/Button';
import { Glyph } from '@/src/shared/components/Glyph';
import { Text } from '@/src/shared/components/Text';
import { Toggle } from '@/src/shared/components/Toggle';

export interface SoundPickerProps {
  sound: string;
  vibrate: boolean;
  ownSounds: OwnSound[];
  onChange: (next: { sound: string; vibrate: boolean }) => void;
  /** The own sound library changed (added or removed). */
  onOwnSoundsChange: () => void;
}

const IMPORT_ERRORS: Partial<Record<string, MessageKey>> = {
  SOUND_INVALID: 'sound.error.invalid',
  SOUND_TOO_BIG: 'sound.error.tooBig',
  SOUND_LIMIT: 'sound.error.limit',
};

function Row({
  name,
  selected,
  onPress,
  onRemove,
  removeLabel,
  testID,
}: {
  name: string;
  selected: boolean;
  onPress: () => void;
  onRemove?: () => void;
  removeLabel?: string;
  testID: string;
}) {
  const { t } = useI18n();
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.row,
        { borderColor: selected ? colors.ink : colors.line },
        selected && styles.rowSelected,
      ]}
    >
      <Pressable
        testID={testID}
        onPress={onPress}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected }}
        accessibilityLabel={t('sheet.sound.row.a11y', { name })}
        style={styles.rowMain}
      >
        <Text variant="title">{name}</Text>
      </Pressable>
      {onRemove ? (
        <Pressable
          onPress={onRemove}
          accessibilityRole="button"
          accessibilityLabel={removeLabel}
          style={styles.remove}
          testID={`${testID}-remove`}
        >
          <Glyph name="close" color={colors.inkDim} />
        </Pressable>
      ) : null}
    </View>
  );
}

/**
 * 006: the sound sheet. Six bundled sounds and the user's own, each previewed on tap
 * (native, alarm volume, at most 5 s), "Add from phone", and the vibration switch.
 */
export function SoundPicker({
  sound,
  vibrate,
  ownSounds,
  onChange,
  onOwnSoundsChange,
}: SoundPickerProps) {
  const { t } = useI18n();
  const [error, setError] = useState<MessageKey | null>(null);
  const [busy, setBusy] = useState(false);

  // FR-003: a preview never outlives the sheet.
  useEffect(
    () => () => {
      AlarmCore.stopPreview().catch(() => undefined);
    },
    [],
  );

  const pick = (next: string) => {
    setError(null);
    onChange({ sound: next, vibrate });
    AlarmCore.previewSound(next).catch(() => undefined);
  };

  const add = async () => {
    setError(null);
    const result = await DocumentPicker.getDocumentAsync({
      type: 'audio/*',
      copyToCacheDirectory: false,
      multiple: false,
    });
    if (result.canceled || result.assets.length === 0) return;
    const asset = result.assets[0];
    setBusy(true);
    try {
      const own = await AlarmCore.importSound(asset.uri, asset.name);
      onOwnSoundsChange();
      pick(`${OWN_SOUND_PREFIX}${own.id}`);
    } catch (e) {
      setError((e instanceof AlarmCoreError && IMPORT_ERRORS[e.code]) || 'error.generic');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (own: OwnSound) => {
    setError(null);
    try {
      await AlarmCore.removeSound(own.id);
      if (sound === `${OWN_SOUND_PREFIX}${own.id}`) onChange({ sound: 'classic', vibrate });
      onOwnSoundsChange();
    } catch {
      setError('error.generic');
    }
  };

  return (
    <View style={styles.wrap}>
      <View accessibilityRole="radiogroup" style={styles.list}>
        {BUNDLED_SOUNDS.map((id) => (
          <Row
            key={id}
            testID={`sound-${id}`}
            name={t(`sound.${id}`)}
            selected={sound === id}
            onPress={() => pick(id)}
          />
        ))}
      </View>

      {ownSounds.length > 0 ? (
        <View style={styles.list} accessibilityRole="radiogroup">
          <Text variant="label" color="inkDim">
            {t('sheet.sound.own')}
          </Text>
          {ownSounds.map((own) => (
            <Row
              key={own.id}
              testID={`sound-own-${own.id}`}
              name={own.name}
              selected={sound === `${OWN_SOUND_PREFIX}${own.id}`}
              onPress={() => pick(`${OWN_SOUND_PREFIX}${own.id}`)}
              onRemove={() => void remove(own)}
              removeLabel={t('sheet.sound.remove', { name: own.name })}
            />
          ))}
        </View>
      ) : null}

      <Button
        variant="secondary"
        label={t('sheet.sound.add')}
        onPress={() => void add()}
        disabled={busy}
        testID="sound-add"
      />
      {error ? (
        <Text variant="body" color="danger" accessibilityLiveRegion="polite" testID="sound-error">
          {t(error)}
        </Text>
      ) : null}

      <View style={styles.vibrate}>
        <Text variant="title" style={styles.vibrateLabel}>
          {t('sheet.sound.vibrate')}
        </Text>
        <Toggle
          testID="sound-vibrate"
          value={vibrate}
          onValueChange={(next) => onChange({ sound, vibrate: next })}
          accessibilityLabel={t('sheet.sound.vibrate')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing[4] },
  list: { gap: spacing[2] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.block,
    minHeight: touchTarget + spacing[1],
  },
  rowSelected: { borderWidth: 2 },
  rowMain: {
    flex: 1,
    minHeight: touchTarget,
    justifyContent: 'center',
    paddingHorizontal: spacing[4],
  },
  remove: {
    width: touchTarget,
    height: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vibrate: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  vibrateLabel: { flex: 1 },
});
