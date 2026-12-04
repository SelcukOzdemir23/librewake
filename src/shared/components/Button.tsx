import { Pressable, StyleSheet } from 'react-native';
import { radius, spacing, touchTarget } from '@/src/shared/theme/tokens';
import { useTheme } from '@/src/shared/theme/useTheme';
import { Text } from './Text';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'quiet';
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

/** Primary (ink fill), secondary (ink outline) or quiet (text). At most one primary per screen. */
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
        primary || secondary ? styles.primary : styles.quiet,
        primary && { backgroundColor: disabled ? colors.line : colors.ink },
        secondary && [styles.secondary, { borderColor: disabled ? colors.line : colors.ink }],
        pressed && !disabled && styles.pressed,
      ]}
    >
      <Text
        variant={primary || secondary ? 'title' : 'label'}
        color={primary ? (disabled ? 'inkDim' : 'bg') : secondary ? 'ink' : 'inkDim'}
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
