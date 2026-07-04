import { useState, useCallback } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { colors, spacing, rounded } from '@/src/shared/theme/tokens';
import { Text } from '@/src/shared/components';
import type { MissionSettingsProps } from '@/src/features/missions/engine';

const PRESETS = [10, 20, 30, 50, 100];

export default function StepMissionSettings({ config, onConfigChange }: MissionSettingsProps) {
  const target = (config.stepTarget as number) ?? 20;

  return (
    <View style={styles.container}>
      <Text variant="labelCaps" color="textMuted" style={styles.label}>
        HEDEF ADIM SAYISI
      </Text>
      <View style={styles.options}>
        {PRESETS.map((step) => {
          const isSelected = target === step;
          return (
            <Pressable
              key={step}
              onPress={() => onConfigChange({ ...config, stepTarget: step })}
              style={({ pressed }) => [
                styles.option,
                isSelected && styles.optionSelected,
                pressed && { opacity: 0.8 },
              ]}
            >
              <Text
                variant="bodyMd"
                color={isSelected ? 'accent' : 'textPrimary'}
                style={isSelected ? { fontWeight: '600' } : undefined}
              >
                {step}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing.sm,
  },
  label: {
    marginBottom: spacing.sm,
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  option: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: rounded.md,
    borderWidth: 1,
    borderColor: colors.border,
    minWidth: 56,
    alignItems: 'center',
  },
  optionSelected: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
});
