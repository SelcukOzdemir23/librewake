import { Pressable, StyleSheet, View } from 'react-native';
import { useI18n } from '@/src/shared/i18n';
import { radius, spacing, touchTarget } from '@/src/shared/theme/tokens';
import { useTheme } from '@/src/shared/theme/useTheme';
import { Text } from '@/src/shared/components/Text';

export type PadKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'delete' | 'check';

const ROWS: PadKey[][] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['delete', '0', 'check'],
];

/**
 * In-app number pad (003 FR-009, FR-019): works over the lock screen, every key is a
 * labelled button of at least 48dp. No system keyboard.
 */
export function MathPad({ onKey, canCheck }: { onKey: (key: PadKey) => void; canCheck: boolean }) {
  const { t } = useI18n();
  const { colors } = useTheme();
  return (
    <View style={styles.pad}>
      {ROWS.map((row) => (
        <View key={row.join('')} style={styles.row}>
          {row.map((key) => {
            const check = key === 'check';
            const disabled = check && !canCheck;
            const label =
              key === 'delete' ? t('ring.math.delete') : check ? t('ring.math.check') : key;
            return (
              <Pressable
                key={key}
                testID={`pad-${key}`}
                onPress={() => onKey(key)}
                disabled={disabled}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityState={{ disabled }}
                style={[
                  styles.key,
                  check
                    ? { backgroundColor: disabled ? colors.line : colors.ink }
                    : { borderColor: colors.line, borderWidth: 1 },
                ]}
              >
                <Text
                  variant={check || key === 'delete' ? 'title' : 'timeL'}
                  color={check ? 'bg' : 'ink'}
                  align="center"
                >
                  {key === 'delete' ? '⌫' : check ? '✓' : key}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { gap: spacing[2] },
  row: { flexDirection: 'row', gap: spacing[2] },
  key: {
    flex: 1,
    minHeight: touchTarget + spacing[2],
    borderRadius: radius.button,
    justifyContent: 'center',
  },
});
