import { View, Pressable, StyleSheet } from 'react-native';
import { colors, spacing, rounded } from '@/src/shared/theme/tokens';
import { Text } from '@/src/shared/components';
import type { MissionSettingsProps, Difficulty } from '@/src/features/missions/engine';

const DIFFICULTIES: { value: Difficulty; label: string; description: string }[] = [
  { value: 'easy', label: 'Kolay', description: '2 basamaklı ±' },
  { value: 'medium', label: 'Orta', description: '3 basamak ±, ×' },
  { value: 'hard', label: 'Zor', description: 'Karışık işlemler' },
];

export default function MathMissionSettings({ config, onConfigChange }: MissionSettingsProps) {
  const currentDifficulty = config.difficulty ?? 'medium';

  return (
    <View style={styles.container}>
      <Text variant="labelCaps" color="textMuted" style={styles.label}>
        ZORLUK
      </Text>
      <View style={styles.options}>
        {DIFFICULTIES.map((d) => {
          const isSelected = d.value === currentDifficulty;
          return (
            <Pressable
              key={d.value}
              onPress={() => onConfigChange({ ...config, difficulty: d.value })}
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
                {d.label}
              </Text>
              <Text variant="bodySm" color="textMuted">
                {d.description}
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
    paddingVertical: spacing.md,
  },
  label: {
    marginBottom: spacing.sm,
  },
  options: {
    gap: spacing.sm,
  },
  option: {
    backgroundColor: colors.surface,
    borderRadius: rounded.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  optionSelected: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
});
