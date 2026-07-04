import { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Modal,
  Pressable,
  Animated,
  StyleSheet,
} from 'react-native';
import { colors, spacing, rounded } from '@/src/shared/theme/tokens';
import { Text } from '@/src/shared/components';
import { verifyPin } from '@/src/shared/utils/pinHash';
import { getStoredPinHash } from '@/src/features/settings/store';

interface EmergencyPinModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function EmergencyPinModal({ visible, onClose, onSuccess }: EmergencyPinModalProps) {
  const [digits, setDigits] = useState(['', '', '', '']);
  const [error, setError] = useState(false);
  const [noPin, setNoPin] = useState(false);
  const shakeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setDigits(['', '', '', '']);
      setError(false);
      setNoPin(false);
      checkPinExists();
    }
  }, [visible]);

  const checkPinExists = async () => {
    const hash = await getStoredPinHash();
    if (!hash) {
      setNoPin(true);
    }
  };

  /* 200ms shake animasyonu */
  useEffect(() => {
    if (error) {
      Animated.sequence([
        Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 8, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
      ]).start(() => setDigits(['', '', '', '']));
    }
  }, [error, shakeAnim]);

  const handleKey = useCallback((key: string) => {
    if (noPin) return;

    if (key === 'backspace') {
      const lastFilled = digits.map((d, i) => d !== '' ? i : -1).filter(i => i >= 0).pop() ?? -1;
      if (lastFilled >= 0) {
        const updated = [...digits];
        updated[lastFilled] = '';
        setDigits(updated);
      }
    } else if (/^\d$/.test(key)) {
      const emptyIndex = digits.findIndex((d) => d === '');
      if (emptyIndex >= 0) {
        const updated = [...digits];
        updated[emptyIndex] = key;
        setDigits(updated);

        // Son kutu doldu → doğrula
        if (emptyIndex === 3) {
          verifyEnteredPin(updated.join(''));
        }
      }
    }
  }, [digits, noPin]);

  const verifyEnteredPin = async (pin: string) => {
    const storedHash = await getStoredPinHash();
    if (!storedHash) {
      setNoPin(true);
      return;
    }
    const isValid = await verifyPin(pin, storedHash);
    if (isValid) {
      onSuccess();
    } else {
      setError(true);
    }
  };

  const numpadKeys = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    ['', '0', 'backspace'],
  ];

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdropPress} onPress={onClose} />
        <Animated.View style={[
          styles.modal,
          { transform: [{ translateX: shakeAnim }] },
        ]}>
          <Text variant="h2" color="textPrimary" style={{ marginBottom: spacing.xs }}>
            Acil Durum Kapatma
          </Text>

          {noPin ? (
            <View>
              <Text variant="bodySm" color="textMuted" style={{ textAlign: 'center', marginBottom: spacing.md }}>
                Önce Ayarlar'dan PIN belirleyin
              </Text>
              <Pressable style={styles.closeBtn} onPress={onClose}>
                <Text variant="bodyMd" color="accent">Kapat</Text>
              </Pressable>
            </View>
          ) : (
            <View>
              <Text variant="bodySm" color="textMuted" style={{ textAlign: 'center', marginBottom: spacing.md }}>
                4 haneli PIN'i gir
              </Text>

              {/* Pin kutuları */}
              <View style={styles.pinRow}>
                {digits.map((d, i) => (
                  <Animated.View
                    key={i}
                    style={[
                      styles.pinBox,
                      error && styles.pinBoxError,
                    ]}
                  >
                    <Text variant="h2" color="textPrimary">
                      {d ? '●' : ''}
                    </Text>
                  </Animated.View>
                ))}
              </View>

              {error && (
                <Text variant="bodySm" color="danger" style={{ textAlign: 'center', marginTop: spacing.sm }}>
                  Yanlış PIN
                </Text>
              )}

              {/* Numpad */}
              <View style={styles.numpad}>
                {numpadKeys.map((row, ri) => (
                  <View key={ri} style={styles.numpadRow}>
                    {row.map((key) => (
                      <Pressable
                        key={key || `e${ri}`}
                        onPress={() => key ? handleKey(key) : undefined}
                        style={({ pressed }) => [
                          styles.numpadKey,
                          key === '' && { backgroundColor: 'transparent' },
                          pressed && key !== '' && { opacity: 0.6 },
                        ]}
                        disabled={key === ''}
                      >
                        {key === 'backspace' ? (
                          <Text variant="bodyMd" color="textSecondary">⌫</Text>
                        ) : (
                          <Text variant="h2" color={key ? 'textPrimary' : 'textMuted'}>
                            {key}
                          </Text>
                        )}
                      </Pressable>
                    ))}
                  </View>
                ))}
              </View>
            </View>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.scrim,
  },
  backdropPress: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  modal: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: rounded.lg,
    padding: spacing.xl,
    width: '85%',
    maxWidth: 340,
    alignItems: 'center',
  },
  closeBtn: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: rounded.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  pinRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  pinBox: {
    width: 56,
    height: 56,
    borderRadius: rounded.md,
    borderWidth: 2,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  pinBoxError: {
    borderColor: colors.danger,
  },
  numpad: {
    marginTop: spacing.lg,
    alignItems: 'center',
  },
  numpadRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  numpadKey: {
    width: 72,
    height: 56,
    borderRadius: rounded.md,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surfaceElevated,
  },
});
