import { View, type ViewProps } from 'react-native';
import { spacing, type spacing as spacingType } from '@/src/shared/theme/tokens';

type SpacingKey = keyof typeof spacingType;

interface StackProps extends ViewProps {
  gap?: SpacingKey;
}

export function Stack({ gap = 'md', style, children, ...props }: StackProps) {
  return (
    <View
      style={[
        { gap: spacing[gap] },
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  );
}
