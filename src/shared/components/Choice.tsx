import { Pressable, StyleSheet } from 'react-native';
import { radius, spacing, touchTarget } from '@/src/shared/theme/tokens';
import { useTheme } from '@/src/shared/theme/useTheme';
import { Text } from './Text';

export interface ChoiceProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
  /** Square cell (day toggles) instead of a text chip. */
  compact?: boolean;
  testID?: string;
}

/** Selectable chip for pickers: ink fill when selected, line border otherwise. */
export function Choice({
  label,
  selected,
  onPress,
  accessibilityLabel,
  compact,
  testID,
}: ChoiceProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={accessibilityLabel ?? label}
      style={[
        styles.base,
        compact ? styles.compact : styles.chip,
        selected
          ? { backgroundColor: colors.ink, borderColor: colors.ink }
          : { borderColor: colors.line },
      ]}
    >
      <Text variant="label" color={selected ? 'bg' : 'ink'} align="center">
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: touchTarget,
    borderWidth: 1,
    borderRadius: radius.button,
    justifyContent: 'center',
  },
  chip: {
    paddingHorizontal: spacing[4],
  },
  compact: {
    flex: 1,
    minWidth: 40,
    paddingHorizontal: spacing[1],
  },
});
