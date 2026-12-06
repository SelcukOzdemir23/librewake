import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlarmCore, type WakeRecord } from '@/modules/alarm-core';
import { useI18n, type I18n } from '@/src/shared/i18n';
import { spacing } from '@/src/shared/theme/tokens';
import { useTheme } from '@/src/shared/theme/useTheme';
import { BottomSheet } from '@/src/shared/components/BottomSheet';
import { Button } from '@/src/shared/components/Button';
import { Text } from '@/src/shared/components/Text';
import { recentDays, streak, useHistory, type DayStatus } from '@/src/features/history/history';

function describeRecord(i18n: I18n, r: WakeRecord): string {
  const d = new Date(r.scheduledAt);
  const date = d.toLocaleDateString(i18n.locale, {
    day: 'numeric',
    month: 'short',
    weekday: 'short',
  });
  const time = i18n.formatTime(d.getHours(), d.getMinutes());
  const name =
    r.label ||
    (r.mission !== 'none' ? i18n.t(`mission.name.${r.mission}`) : i18n.t('history.alarm'));
  const parts = [i18n.t(`history.outcome.${r.outcome}`)];
  if (r.snoozed) parts.push(i18n.t('history.snoozed'));
  if (r.check === 'unanswered') parts.push(i18n.t('history.check.unanswered'));
  if (r.check === 'confirmed') parts.push(i18n.t('history.check.confirmed'));
  return `${date} ${time} · ${name}\n${parts.join(', ')}`;
}

function DayMarks({ days }: { days: { day: string; status: DayStatus }[] }) {
  const { t } = useI18n();
  const { colors } = useTheme();
  const ok = days.filter((d) => d.status === 'success').length;
  const fail = days.filter((d) => d.status === 'fail').length;
  return (
    <View
      style={styles.marks}
      accessible
      accessibilityLabel={t('history.days.a11y', { ok, fail })}
      testID="day-marks"
    >
      {days.map((d) => (
        <View
          key={d.day}
          style={[
            styles.mark,
            d.status === 'success'
              ? { backgroundColor: colors.ink }
              : d.status === 'fail'
                ? { borderColor: colors.inkDim, borderWidth: 2 }
                : { backgroundColor: colors.line },
          ]}
        />
      ))}
    </View>
  );
}

/** 007 US1, US3: the streak, the last 30 days, recent rings, and delete. */
export default function HistoryScreen() {
  const i18n = useI18n();
  const { t } = i18n;
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { records, reload } = useHistory();
  const [confirm, setConfirm] = useState(false);

  // Rings end natively while this tab is not shown; read again whenever it is.
  useFocusEffect(useCallback(() => reload(), [reload]));

  const del = async () => {
    setConfirm(false);
    await AlarmCore.clearHistory().catch(() => undefined);
    reload();
  };

  const s = streak(records ?? []);
  const sentence =
    s.current === 0
      ? t('history.streak.zero')
      : s.current === 1
        ? t('history.streak.one')
        : t('history.streak', { count: s.current });

  return (
    <View
      style={[styles.screen, { backgroundColor: colors.bg, paddingTop: insets.top + spacing[6] }]}
    >
      <FlatList
        data={records ?? []}
        keyExtractor={(r) => `${r.alarmId}@${r.scheduledAt}`}
        contentContainerStyle={styles.body}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text variant="title" accessibilityRole="header">
              {t('history.title')}
            </Text>
            {records && records.length === 0 ? (
              <Text variant="sentenceM" testID="history-empty">
                {t('history.empty')}
              </Text>
            ) : records ? (
              <>
                <Text variant="numberXl" testID="streak-number">
                  {String(s.current)}
                </Text>
                <Text variant="sentenceM">{sentence}</Text>
                {s.best > 0 ? (
                  <Text variant="body" color="inkDim">
                    {s.best === 1 ? t('history.best.one') : t('history.best', { count: s.best })}
                  </Text>
                ) : null}
                <Text variant="label" color="inkDim" style={styles.recent}>
                  {t('history.last30')}
                </Text>
                <DayMarks days={recentDays(records, new Date())} />
                <Text variant="label" color="inkDim" style={styles.recent}>
                  {t('history.recent')}
                </Text>
              </>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <View style={[styles.row, { borderBottomColor: colors.line }]}>
            <Text variant="body">{describeRecord(i18n, item)}</Text>
          </View>
        )}
        ListFooterComponent={
          records && records.length > 0 ? (
            <View style={styles.footer}>
              <Button
                variant="quiet"
                label={t('history.delete')}
                onPress={() => setConfirm(true)}
                testID="history-delete"
              />
            </View>
          ) : null
        }
      />
      <BottomSheet
        visible={confirm}
        title={t('history.delete.title')}
        doneLabel={t('history.delete.cancel')}
        onClose={() => setConfirm(false)}
      >
        <Button
          label={t('history.delete.confirm')}
          onPress={() => void del()}
          testID="history-delete-confirm"
        />
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  body: { paddingHorizontal: spacing[5], paddingBottom: spacing[6] },
  header: { gap: spacing[3] },
  marks: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: spacing[2] },
  mark: { width: 16, height: 16, borderRadius: 4 },
  recent: { marginTop: spacing[5] },
  row: { paddingVertical: spacing[3], borderBottomWidth: 1 },
  footer: { marginTop: spacing[6] },
});
