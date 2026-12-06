import Svg, { Line, Path } from 'react-native-svg';

export interface LogoMarkProps {
  size?: number;
  color: string;
  /** The sun's color; defaults to the Light mission yellow passed in by the caller. */
  accent: string;
}

/**
 * The LibreWake mark (design pass 2026-12-06): a half sun rising on a horizon, with one
 * arc of light. Same
 * geometry as the launcher icon (scripts/build-icon.py). Decorative; the name is text.
 */
export function LogoMark({ size = 28, color, accent }: LogoMarkProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Path d="M15 32a9 9 0 0 1 18 0z" fill={accent} />
      <Path d="M9 32a15 15 0 0 1 30 0" stroke={color} strokeWidth={3.5} strokeLinecap="round" />
      <Line x1="5" y1="32" x2="43" y2="32" stroke={color} strokeWidth={3.5} strokeLinecap="round" />
    </Svg>
  );
}
