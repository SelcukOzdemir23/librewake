import Svg, { Line, Path } from 'react-native-svg';

export type GlyphName =
  'light' | 'math' | 'step' | 'add' | 'close' | 'alarm' | 'history' | 'settings';

export interface GlyphProps {
  name: GlyphName;
  color: string;
  size?: number;
}

/**
 * In-project glyphs at 2px stroke on a 24 grid (DESIGN.md §5). Decorative only: the
 * meaning is always also given in text, so glyphs are hidden from screen readers.
 */
export function Glyph({ name, color, size = 24 }: GlyphProps) {
  const stroke = { stroke: color, strokeWidth: 2, strokeLinecap: 'round' as const };
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {name === 'light' && (
        <>
          <Path d="M6 16a6 6 0 0 1 12 0" {...stroke} />
          <Line x1="3" y1="19" x2="21" y2="19" {...stroke} />
        </>
      )}
      {name === 'math' && (
        <>
          <Line x1="12" y1="4" x2="12" y2="12" {...stroke} />
          <Line x1="8" y1="8" x2="16" y2="8" {...stroke} />
          <Line x1="8" y1="17" x2="16" y2="17" {...stroke} />
        </>
      )}
      {name === 'step' && (
        <>
          <Line x1="8" y1="5" x2="8" y2="13" {...stroke} />
          <Line x1="16" y1="11" x2="16" y2="19" {...stroke} />
        </>
      )}
      {name === 'add' && (
        <>
          <Line x1="12" y1="5" x2="12" y2="19" {...stroke} />
          <Line x1="5" y1="12" x2="19" y2="12" {...stroke} />
        </>
      )}
      {name === 'close' && (
        <>
          <Line x1="6" y1="6" x2="18" y2="18" {...stroke} />
          <Line x1="18" y1="6" x2="6" y2="18" {...stroke} />
        </>
      )}
      {name === 'history' && (
        <>
          <Line x1="5" y1="19" x2="5" y2="13" {...stroke} />
          <Line x1="10" y1="19" x2="10" y2="8" {...stroke} />
          <Line x1="15" y1="19" x2="15" y2="11" {...stroke} />
          <Line x1="20" y1="19" x2="20" y2="5" {...stroke} />
        </>
      )}
      {name === 'settings' && (
        <>
          <Line x1="4" y1="7" x2="20" y2="7" {...stroke} />
          <Line x1="4" y1="17" x2="20" y2="17" {...stroke} />
          <Path d="M9 4.5v5M15 14.5v5" {...stroke} />
        </>
      )}
      {name === 'alarm' && (
        <>
          <Path d="M12 20a7 7 0 1 0 0-14 7 7 0 0 0 0 14z" {...stroke} />
          <Path d="M12 9.5V13l2.5 1.5" {...stroke} />
        </>
      )}
    </Svg>
  );
}
