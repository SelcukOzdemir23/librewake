import { Pressable, StyleSheet } from 'react-native';
import { radius, spacing, touchTarget } from '@/src/shared/theme/tokens';
import { useTheme } from '@/src/shared/theme/useTheme';
import { Text } from './Text';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'quiet';
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

/** Primary (ink fill), secondary (ink outline), danger (red outline) or quiet (text). */
export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  accessibilityLabel,
  accessibilityHint,
  testID,
}: ButtonProps) {
  const { colors } = useTheme();
  const primary = variant === 'primary';
  const secondary = variant === 'secondary';
  const danger = variant === 'danger';
  const outlined = secondary || danger;
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.base,
        primary || outlined ? styles.primary : styles.quiet,
        primary && { backgroundColor: disabled ? colors.line : colors.ink },
        outlined && [
          styles.secondary,
          { borderColor: disabled ? colors.line : danger ? colors.danger : colors.ink },
        ],
        pressed && !disabled && styles.pressed,
      ]}
    >
      <Text
        variant={primary || outlined ? 'title' : 'label'}
        color={
          primary ? (disabled ? 'inkDim' : 'bg') : danger ? 'danger' : secondary ? 'ink' : 'inkDim'
        }
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: touchTarget,
    justifyContent: 'center',
  },
  primary: {
    minHeight: 52,
    borderRadius: radius.button,
    paddingHorizontal: spacing[5],
    alignItems: 'center',
  },
  secondary: {
    borderWidth: 2,
  },
  quiet: {
    paddingHorizontal: spacing[1],
  },
  pressed: {
    transform: [{ scale: 0.98 }],
  },
});
