import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { ReadinessFacts } from '@/modules/alarm-core';
import { useI18n, type MessageKey } from '@/src/shared/i18n';
import { spacing } from '@/src/shared/theme/tokens';
import { useTheme } from '@/src/shared/theme/useTheme';
import { BottomSheet } from '@/src/shared/components/BottomSheet';
import { Text } from '@/src/shared/components/Text';
import { evaluateReadiness } from './evaluate';
import { ReadinessLine } from './ReadinessLine';

export interface ReadinessChipProps {
  facts: ReadinessFacts | null;
  now: Date;
  onRefresh: () => void;
  onOpenSetup: () => void;
}

/**
 * Design pass 2026-12-06: the readiness state as a small chip (dot + one word) instead of
 * a full sentence. A tap opens the full sentence with its single fix (002 FR-016).
 */
export function ReadinessChip({ facts, now, onRefresh, onOpenSetup }: ReadinessChipProps) {
  const i18n = useI18n();
  const { t } = i18n;
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const item = evaluateReadiness(facts);
  if (!item) return null;

  let word: string;
  let dot: string;
  if (item.kind === 'ready') {
    word = t('ready.chip.ok');
    dot = colors.ready;
  } else if (item.kind === 'suggestTest') {
    word = t('ready.chip.test');
    dot = colors.inkDim;
  } else if (item.kind === 'testPending') {
    const at = new Date(item.at);
    word = t('ready.chip.testPending', { time: i18n.formatTime(at.getHours(), at.getMinutes()) });
    dot = colors.inkDim;
  } else {
    word = t(`ready.chip.${item.key}` as MessageKey);
    dot = colors.danger;
  }

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={t('ready.chip.a11y', { status: word })}
        style={[styles.chip, { backgroundColor: colors.surface, borderColor: colors.line }]}
        testID="readiness-chip"
        hitSlop={8}
      >
        <View style={[styles.dot, { backgroundColor: dot }]} />
        <Text variant="label" numberOfLines={1}>
          {word}
        </Text>
      </Pressable>
      <BottomSheet
        visible={open}
        title={t('ready.sheet.title')}
        doneLabel={t('sheet.done')}
        onClose={() => setOpen(false)}
      >
        <ReadinessLine
          facts={facts}
          now={now}
          onRefresh={onRefresh}
          onOpenSetup={() => {
            setOpen(false);
            onOpenSetup();
          }}
        />
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: spacing[3],
    minHeight: 32,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
