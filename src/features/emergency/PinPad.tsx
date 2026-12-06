import { Pressable, StyleSheet, View } from 'react-native';
import { useI18n } from '@/src/shared/i18n';
import { radius, spacing, touchTarget } from '@/src/shared/theme/tokens';
import { useTheme } from '@/src/shared/theme/useTheme';
import { Text } from '@/src/shared/components/Text';

export const PIN_LENGTH = 4;

const ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['', '0', 'delete'],
];

export interface PinPadProps {
  value: string;
  onChange: (value: string) => void;
  /** Called once the fourth digit is typed. */
  onComplete: (pin: string) => void;
  disabled?: boolean;
}

/**
 * 005 FR-007: a 4-digit pad with dots, labelled 48dp keys, no system keyboard (works over
 * the lock screen). The digits are never shown, only how many were typed.
 */
export function PinPad({ value, onChange, onComplete, disabled }: PinPadProps) {
  const { t } = useI18n();
  const { colors } = useTheme();

  const press = (key: string) => {
    if (disabled) return;
    if (key === 'delete') {
      onChange(value.slice(0, -1));
      return;
    }
    if (value.length >= PIN_LENGTH) return;
    const next = value + key;
    onChange(next);
    if (next.length === PIN_LENGTH) onComplete(next);
  };

  return (
    <View style={styles.wrap}>
      <View
        style={styles.dots}
        accessible
        accessibilityLabel={t('pin.entered.a11y', { count: value.length })}
        testID="pin-dots"
      >
        {Array.from({ length: PIN_LENGTH }, (_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              { borderColor: colors.ink },
              i < value.length ? { backgroundColor: colors.ink } : null,
            ]}
          />
        ))}
      </View>
      {ROWS.map((row) => (
        <View key={row.join('-')} style={styles.row}>
          {row.map((key, index) =>
            key === '' ? (
              <View key={`blank-${index}`} style={styles.key} />
            ) : (
              <Pressable
                key={key}
                testID={`pin-${key}`}
                onPress={() => press(key)}
                disabled={disabled}
                accessibilityRole="button"
                accessibilityLabel={key === 'delete' ? t('pin.key.delete') : key}
                accessibilityState={{ disabled: !!disabled }}
                style={[styles.key, { borderColor: colors.line }, styles.keyBorder]}
              >
                <Text variant={key === 'delete' ? 'title' : 'timeL'} align="center">
                  {key === 'delete' ? '⌫' : key}
                </Text>
              </Pressable>
            ),
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing[2] },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing[4],
    paddingVertical: spacing[3],
  },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2 },
  row: { flexDirection: 'row', gap: spacing[2] },
  key: {
    flex: 1,
    minHeight: touchTarget + spacing[1],
    borderRadius: radius.button,
    justifyContent: 'center',
  },
  keyBorder: { borderWidth: 1 },
});
