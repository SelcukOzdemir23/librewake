import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlarmCoreError, type Alarm } from '@/modules/alarm-core';
import { useI18n, type MessageKey } from '@/src/shared/i18n';
import { spacing, touchTarget } from '@/src/shared/theme/tokens';
import { useTheme } from '@/src/shared/theme/useTheme';
import { BottomSheet } from '@/src/shared/components/BottomSheet';
import { Button } from '@/src/shared/components/Button';
import { Glyph } from '@/src/shared/components/Glyph';
import { Text } from '@/src/shared/components/Text';
import { EditorSentence } from '@/src/features/alarm/components/EditorSentence';
import { useFlash } from '@/src/features/alarm/flash';
import { createAlarmDraft, useAlarmStore } from '@/src/features/alarm/store';
import { requestNotificationsIfNeeded } from '@/src/features/readiness/notifications';

const ERROR_KEYS: Partial<Record<string, MessageKey>> = {
  STORAGE_FAILED: 'error.storage',
  LIMIT_REACHED: 'error.limit',
  SCHEDULE_FAILED: 'error.schedule',
};

function errorKey(error: unknown): MessageKey {
  return (error instanceof AlarmCoreError && ERROR_KEYS[error.code]) || 'error.generic';
}

/** Default time for a new alarm: the next full hour. */
function defaultDraft(): Alarm {
  const hour = (new Date().getHours() + 1) % 24;
  return createAlarmDraft(hour, 0);
}

export default function AlarmEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const { t, formatTime } = useI18n();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const existing = useAlarmStore((s) => s.alarms.find((a) => a.id === id));
  const save = useAlarmStore((s) => s.save);
  const remove = useAlarmStore((s) => s.remove);
  const showSaved = useFlash((s) => s.showSaved);

  const [draft, setDraft] = useState<Alarm | null>(() =>
    isNew ? defaultDraft() : (existing ?? null),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Editing an alarm that loads after the screen mounts (cold start into this route).
  useEffect(() => {
    if (!draft && existing) setDraft(existing);
  }, [draft, existing]);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const onSave = async () => {
    if (!draft || busy) return;
    setBusy(true);
    setError(null);
    try {
      // A saved alarm is always switched on: the user just chose when it should ring.
      const result = await save({ ...draft, enabled: true });
      if (result.nextTriggerAt != null) showSaved(result.nextTriggerAt);
      // The ring screen needs notifications (FR-025). If refused, home explains it.
      await requestNotificationsIfNeeded().catch(() => false);
      close();
    } catch (e) {
      setError(errorKey(e));
    } finally {
      setBusy(false);
    }
  };

  const onDelete = async () => {
    if (!draft) return;
    setConfirmDelete(false);
    try {
      await remove(draft.id);
      close();
    } catch (e) {
      setError(errorKey(e));
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg, paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <Pressable
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel={t('editor.close')}
          style={styles.iconButton}
        >
          <Glyph name="close" color={colors.ink} />
        </Pressable>
        <Text variant="label" color="inkDim" accessibilityRole="header">
          {t(isNew ? 'editor.title.new' : 'editor.title.edit')}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        {draft ? <EditorSentence alarm={draft} onChange={setDraft} /> : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing[5] }]}>
        {error ? (
          <Text variant="body" color="danger" accessibilityLiveRegion="polite">
            {t(error)}
          </Text>
        ) : null}
        {!isNew && draft ? (
          <Button
            variant="danger"
            label={t('editor.delete')}
            onPress={() => setConfirmDelete(true)}
          />
        ) : null}
        <Button label={t('editor.save')} onPress={onSave} disabled={!draft || busy} testID="save" />
      </View>

      {draft ? (
        <BottomSheet
          visible={confirmDelete}
          title={t('block.delete.title', { time: formatTime(draft.hour, draft.minute) })}
          doneLabel={t('block.delete.cancel')}
          onClose={() => setConfirmDelete(false)}
        >
          <Button label={t('block.delete.confirm')} onPress={onDelete} testID="confirm-delete" />
        </BottomSheet>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    paddingHorizontal: spacing[3],
    minHeight: touchTarget + spacing[2],
  },
  iconButton: {
    width: touchTarget,
    height: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingHorizontal: spacing[5],
    paddingTop: spacing[6],
  },
  footer: {
    paddingHorizontal: spacing[5],
    gap: spacing[3],
  },
});
