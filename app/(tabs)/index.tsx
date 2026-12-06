import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MAX_ALARMS, type Alarm } from '@/modules/alarm-core';
import { useI18n } from '@/src/shared/i18n';
import { spacing } from '@/src/shared/theme/tokens';
import { useTheme } from '@/src/shared/theme/useTheme';
import { BottomSheet } from '@/src/shared/components/BottomSheet';
import { Button } from '@/src/shared/components/Button';
import { Text } from '@/src/shared/components/Text';
import { AlarmBlock } from '@/src/features/alarm/components/AlarmBlock';
import { NextAlarmSentence } from '@/src/features/alarm/components/NextAlarmSentence';
import { formatDuration } from '@/src/features/alarm/duration';
import { useFlash } from '@/src/features/alarm/flash';
import { useAlarmStore } from '@/src/features/alarm/store';
import { useNow, useRingState } from '@/src/features/alarm/useRingState';
import { ReadinessChip } from '@/src/features/readiness/ReadinessChip';
import { LogoMark } from '@/src/shared/components/LogoMark';
import { useReadiness } from '@/src/features/readiness/useReadiness';

const FLASH_MS = 6000;

function SavedFlash({ now }: { now: Date }) {
  const i18n = useI18n();
  const at = useFlash((s) => s.savedNextTriggerAt);
  const clear = useFlash((s) => s.clear);
  useEffect(() => {
    if (at == null) return;
    const id = setTimeout(clear, FLASH_MS);
    return () => clearTimeout(id);
  }, [at, clear]);
  if (at == null) return null;
  return (
    <Text variant="body" color="ready" accessibilityLiveRegion="polite" testID="saved-flash">
      {i18n.t('editor.saved', { duration: formatDuration(i18n, at - now.getTime()) })}
    </Text>
  );
}

export default function Home() {
  const { t, formatTime } = useI18n();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const alarms = useAlarmStore((s) => s.alarms);
  const loaded = useAlarmStore((s) => s.loaded);
  const setEnabled = useAlarmStore((s) => s.setEnabled);
  const remove = useAlarmStore((s) => s.remove);
  const ring = useRingState();
  const now = useNow();
  const { facts, refresh } = useReadiness();
  const [toDelete, setToDelete] = useState<Alarm | null>(null);
  const [error, setError] = useState(false);

  const atLimit = alarms.length >= MAX_ALARMS;
  const add = () => router.push('/alarm/new');
  const openSetup = () => router.push({ pathname: '/onboarding', params: { mode: 'reopen' } });
  const edit = (id: string) => router.push({ pathname: '/alarm/[id]', params: { id } });

  const attempt = (action: Promise<unknown>) => {
    setError(false);
    action.catch(() => setError(true));
  };

  const header = (
    <View style={styles.header}>
      <View style={styles.top}>
        <View style={styles.brand}>
          <LogoMark color={colors.ink} accent={colors.missionLight} />
          <Text variant="title" accessibilityRole="header">
            {t('app.name')}
          </Text>
        </View>
        <ReadinessChip
          facts={facts}
          now={now}
          onRefresh={() => void refresh()}
          onOpenSetup={openSetup}
        />
      </View>
      {alarms.length > 0 ? (
        <NextAlarmSentence alarms={alarms} ring={ring} now={now} onEdit={edit} onAdd={add} />
      ) : (
        <View style={styles.empty}>
          <Text variant="sentenceL" accessibilityRole="header">
            {t('home.empty.title')}
          </Text>
          <Text variant="sentenceL" color="inkDim">
            {t('home.empty.body')}
          </Text>
        </View>
      )}
      <SavedFlash now={now} />
      {error ? (
        <Text variant="body" color="danger" accessibilityLiveRegion="polite">
          {t('error.generic')}
        </Text>
      ) : null}
    </View>
  );

  return (
    <View
      style={[styles.screen, { backgroundColor: colors.bg, paddingTop: insets.top + spacing[6] }]}
    >
      <FlatList
        data={loaded ? alarms : []}
        keyExtractor={(a) => a.id}
        ListHeaderComponent={header}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <AlarmBlock
            alarm={item}
            snoozedUntil={
              ring?.state === 'snoozed' && ring.alarmId === item.id ? ring.snoozeUntil : null
            }
            onToggle={(enabled) => attempt(setEnabled(item.id, enabled))}
            onEdit={() => edit(item.id)}
            onDelete={() => attempt(remove(item.id))}
            onRequestDelete={() => setToDelete(item)}
          />
        )}
      />
      <View style={[styles.footer, { paddingBottom: spacing[5] }]}>
        {atLimit ? (
          <Text variant="label" color="inkDim">
            {t('home.limit')}
          </Text>
        ) : null}
        <Button label={t('home.add')} onPress={add} disabled={atLimit} testID="add-alarm" />
      </View>

      <BottomSheet
        visible={toDelete != null}
        title={
          toDelete
            ? t('block.delete.title', { time: formatTime(toDelete.hour, toDelete.minute) })
            : ''
        }
        doneLabel={t('block.delete.cancel')}
        onClose={() => setToDelete(null)}
      >
        <Button
          label={t('block.delete.confirm')}
          testID="confirm-delete"
          onPress={() => {
            if (toDelete) attempt(remove(toDelete.id));
            setToDelete(null);
          }}
        />
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[3],
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  screen: {
    flex: 1,
  },
  list: {
    paddingHorizontal: spacing[5],
    paddingBottom: spacing[6],
    gap: spacing[3],
  },
  header: {
    gap: spacing[4],
    marginBottom: spacing[5],
  },
  empty: {
    gap: spacing[1],
  },
  footer: {
    paddingHorizontal: spacing[5],
    paddingTop: spacing[3],
    gap: spacing[2],
  },
});
