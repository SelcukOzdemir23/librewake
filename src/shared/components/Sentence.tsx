import { Fragment } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { Segment } from '@/src/shared/i18n';
import { slotUnderline, type TypeVariant } from '@/src/shared/theme/tokens';
import { useTheme } from '@/src/shared/theme/useTheme';
import { Text } from './Text';

export interface SlotProps {
  /** Visible value, e.g. "07:00". */
  text: string;
  /** Names the action and current value: "Change alarm time, now 07:00". */
  a11yLabel: string;
  onPress: () => void;
  testID?: string;
}

export interface SentenceProps {
  segments: Segment[];
  slots: Record<string, SlotProps | undefined>;
  variant?: TypeVariant;
  color?: 'ink' | 'danger' | 'ready' | 'onMission';
  testID?: string;
}

function Slot({
  text,
  a11yLabel,
  onPress,
  testID,
  variant,
  color,
}: SlotProps & {
  variant: TypeVariant;
  color: SentenceProps['color'];
}) {
  const { colors } = useTheme();
  // Grow the touch area only into half of the row gap, so stacked lines never overlap.
  const extra = slotUnderline.rowGap / 2;
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
      hitSlop={{ top: extra, bottom: extra, left: 2, right: 2 }}
      style={({ pressed }) => [
        styles.slot,
        { backgroundColor: pressed ? colors.line : colors.slot },
      ]}
    >
      <Text variant={variant} color={color}>
        {text}
      </Text>
      <View style={[styles.underline, { backgroundColor: colors[color ?? 'ink'] }]} />
    </Pressable>
  );
}

/**
 * A sentence from an i18n template. Words wrap like text; [[slots]] are underlined,
 * tappable buttons (DESIGN.md §5). Missing slots render nothing.
 */
export function Sentence({
  segments,
  slots,
  variant = 'sentenceL',
  color = 'ink',
  testID,
}: SentenceProps) {
  const fullText = segments
    .map((s) => (s.kind === 'text' ? s.text : (slots[s.name]?.text ?? '')))
    .join('')
    .replace(/\s+/g, ' ')
    .trim();

  return (
    <View testID={testID} style={styles.row} accessible={false}>
      {/* The whole sentence for screen readers, then each slot as its own button. */}
      <View accessible accessibilityLabel={fullText} style={styles.srOnly} />
      {segments.map((segment, i) => {
        if (segment.kind === 'slot') {
          const slot = slots[segment.name];
          if (!slot) return null;
          // A suffix written right after the slot ("12:12'de") must not wrap away from it.
          const next = segments[i + 1];
          const glued =
            next?.kind === 'text' && next.text.length > 0 && !/^\s/.test(next.text)
              ? next.text.split(/(?<=\s)/)[0]
              : null;
          return glued ? (
            <Fragment key={`s${i}`}>
              <View style={styles.glued}>
                <Slot {...slot} variant={variant} color={color} />
                <Text
                  variant={variant}
                  color={color}
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                  style={styles.suffix}
                >
                  {glued.replace('\n', '')}
                </Text>
              </View>
              {glued.includes('\n') ? <View style={styles.lineBreak} testID="line-break" /> : null}
            </Fragment>
          ) : (
            <Slot key={`s${i}`} {...slot} variant={variant} color={color} />
          );
        }
        // Split into words so the sentence wraps naturally; keep trailing spaces on words.
        const prev = segments[i - 1];
        const words = segment.text.split(/(?<=\s)/);
        // The first word was already rendered next to the preceding slot.
        if (prev?.kind === 'slot' && slots[prev.name] && !/^\s/.test(segment.text)) words.shift();
        return (
          <Fragment key={`t${i}`}>
            {words.map((word, j) => (
              <Fragment key={j}>
                <Text
                  variant={variant}
                  color={color}
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                >
                  {word.replace('\n', '')}
                </Text>
                {/* A "\n" in the template starts a new line (editor: one clause per line). */}
                {word.includes('\n') ? <View style={styles.lineBreak} testID="line-break" /> : null}
              </Fragment>
            ))}
          </Fragment>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    rowGap: slotUnderline.rowGap,
  },
  slot: {
    borderRadius: slotUnderline.radius,
    paddingHorizontal: slotUnderline.padX,
    paddingTop: slotUnderline.padY,
    paddingBottom: slotUnderline.padY + slotUnderline.width,
  },
  underline: {
    position: 'absolute',
    left: slotUnderline.padX,
    right: slotUnderline.padX,
    bottom: slotUnderline.padY,
    height: slotUnderline.width,
    borderRadius: slotUnderline.width / 2,
  },
  // A suffix sits right after the slot's text, not after its tinted padding ("22:00'de").
  suffix: {
    marginLeft: -slotUnderline.padX + 1,
  },
  lineBreak: {
    width: '100%',
    height: 0,
  },
  glued: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  srOnly: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
});
