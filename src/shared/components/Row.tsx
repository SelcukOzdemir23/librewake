import { View, type ViewProps } from 'react-native';
import { spacing, type spacing as spacingType } from '@/src/shared/theme/tokens';

type SpacingKey = keyof typeof spacingType;

interface RowProps extends ViewProps {
  gap?: SpacingKey;
  align?: 'center' | 'start' | 'end' | 'stretch';
  justify?: 'center' | 'start' | 'end' | 'between' | 'around';
}

const alignMap = {
  center: 'center' as const,
  start: 'flex-start' as const,
  end: 'flex-end' as const,
  stretch: 'stretch' as const,
};

const justifyMap = {
  center: 'center' as const,
  start: 'flex-start' as const,
  end: 'flex-end' as const,
  between: 'space-between' as const,
  around: 'space-around' as const,
};

export function Row({ gap = 'sm', align = 'center', justify, style, children, ...props }: RowProps) {
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: alignMap[align],
          gap: spacing[gap],
          ...(justify ? { justifyContent: justifyMap[justify] } : {}),
        },
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  );
}
