import { StyleSheet, Text as RNText, type TextProps as RNTextProps } from 'react-native';
import { typography, type ColorName, type TypeVariant } from '@/src/shared/theme/tokens';
import { useTheme } from '@/src/shared/theme/useTheme';

export interface TextProps extends RNTextProps {
  variant?: TypeVariant;
  color?: ColorName;
  align?: 'left' | 'center';
}

const variantStyles = StyleSheet.create(
  Object.fromEntries(
    Object.entries(typography).map(([name, t]) => [
      name,
      {
        fontFamily: t.fontFamily,
        fontSize: t.fontSize,
        lineHeight: t.lineHeight,
        letterSpacing: t.letterSpacing,
        fontVariant: t.tabular ? (['tabular-nums'] as const) : undefined,
      },
    ]),
  ) as Record<TypeVariant, object>,
);

const alignStyles = StyleSheet.create({
  left: { textAlign: 'left' },
  center: { textAlign: 'center' },
});

/** Text from the DESIGN.md type scale. Display sizes cap system scaling at 1.3×. */
export function Text({
  variant = 'body',
  color = 'ink',
  align = 'left',
  style,
  ...rest
}: TextProps) {
  const { colors } = useTheme();
  return (
    <RNText
      allowFontScaling
      maxFontSizeMultiplier={typography[variant].maxScale}
      style={[variantStyles[variant], alignStyles[align], { color: colors[color] }, style]}
      {...rest}
    />
  );
}
