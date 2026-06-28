import { Pressable, type PressableProps, type ViewStyle } from 'react-native';
import { colors, rounded, spacing, layout } from '@/src/shared/theme/tokens';
import { Text } from './Text';

type ButtonVariant = 'cta' | 'outline' | 'ghost';

interface ButtonProps extends PressableProps {
  variant?: ButtonVariant;
  title: string;
  fullWidth?: boolean;
}

function getButtonStyle(variant: ButtonVariant, pressed: boolean): ViewStyle {
  const base: ViewStyle = {
    height: layout.ctaHeight,
    borderRadius: rounded.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  };

  switch (variant) {
    case 'cta':
      return {
        ...base,
        backgroundColor: pressed ? colors.accentPressed : colors.accent,
      };
    case 'outline':
      return {
        ...base,
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: pressed ? colors.borderStrong : colors.border,
      };
    case 'ghost':
      return {
        ...base,
        backgroundColor: pressed ? colors.surface : 'transparent',
        height: 44,
      };
  }
}

function getTextColor(variant: ButtonVariant): keyof typeof colors {
  switch (variant) {
    case 'cta':
      return 'ink';
    case 'outline':
      return 'textPrimary';
    case 'ghost':
      return 'textSecondary';
  }
}

export function Button({ variant = 'cta', title, fullWidth = false, style, ...props }: ButtonProps) {
  return (
    <Pressable
      style={({ pressed }) => [
        getButtonStyle(variant, pressed),
        fullWidth && { alignSelf: 'stretch' as const, width: '100%' as const },
        style as ViewStyle,
      ]}
      {...props}
    >
      {({ pressed }) => (
        <Text
          variant="bodySm"
          color={getTextColor(variant)}
          style={[
            variant === 'cta' && { fontWeight: '600' },
            pressed && variant === 'ghost' && { color: colors.textPrimary },
          ]}
        >
          {title}
        </Text>
      )}
    </Pressable>
  );
}
