import { Text as RNText, type TextProps as RNTextProps, StyleSheet } from 'react-native';
import { colors, typography } from '@/src/shared/theme/tokens';

type TextVariant = keyof typeof typography;

interface TextProps extends RNTextProps {
  variant?: TextVariant;
  color?: keyof typeof colors;
}

const variantStyles = StyleSheet.create({
  clockDisplay: {
    fontFamily: typography.clockDisplay.fontFamily,
    fontSize: typography.clockDisplay.fontSize,
    fontWeight: typography.clockDisplay.fontWeight,
    lineHeight: typography.clockDisplay.fontSize * typography.clockDisplay.lineHeight,
    letterSpacing: typography.clockDisplay.letterSpacing,
  },
  h1: {
    fontFamily: typography.h1.fontFamily,
    fontSize: typography.h1.fontSize,
    fontWeight: typography.h1.fontWeight,
    lineHeight: typography.h1.fontSize * typography.h1.lineHeight,
    letterSpacing: typography.h1.letterSpacing,
  },
  h2: {
    fontFamily: typography.h2.fontFamily,
    fontSize: typography.h2.fontSize,
    fontWeight: typography.h2.fontWeight,
    lineHeight: typography.h2.fontSize * typography.h2.lineHeight,
  },
  bodyMd: {
    fontFamily: typography.bodyMd.fontFamily,
    fontSize: typography.bodyMd.fontSize,
    fontWeight: typography.bodyMd.fontWeight,
    lineHeight: typography.bodyMd.fontSize * typography.bodyMd.lineHeight,
  },
  bodySm: {
    fontFamily: typography.bodySm.fontFamily,
    fontSize: typography.bodySm.fontSize,
    fontWeight: typography.bodySm.fontWeight,
    lineHeight: typography.bodySm.fontSize * typography.bodySm.lineHeight,
  },
  labelCaps: {
    fontFamily: typography.labelCaps.fontFamily,
    fontSize: typography.labelCaps.fontSize,
    fontWeight: typography.labelCaps.fontWeight,
    letterSpacing: typography.labelCaps.letterSpacing,
  },
  monoStep: {
    fontFamily: typography.monoStep.fontFamily,
    fontSize: typography.monoStep.fontSize,
    fontWeight: typography.monoStep.fontWeight,
    lineHeight: typography.monoStep.fontSize,
  },
});

export function Text({ variant = 'bodyMd', color = 'textPrimary', style, ...props }: TextProps) {
  return (
    <RNText
      style={[
        { color: colors[color] },
        variantStyles[variant],
        style,
      ]}
      {...props}
    />
  );
}
