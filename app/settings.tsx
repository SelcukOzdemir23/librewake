import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { colors, spacing, rounded, layout, typography } from '@/src/shared/theme/tokens';
import { Text, Row, BottomSheet } from '@/src/shared/components';
import { useSettingsStore, getStoredPinHash } from '@/src/features/settings/store';
import { hashPin, isValidPin, verifyPin } from '@/src/shared/utils/pinHash';

const SOUND_OPTIONS = [
  { id: 'alarm_default.wav', label: 'Varsayılan', description: 'Klasik alarm sesi' },
];

export default function SettingsScreen() {
  const router = useRouter();
  const { selectedSound, hasPin, setSelectedSound, savePin, clearPin, loadSettings } = useSettingsStore();

  const [pinMode, setPinMode] = useState<'none' | 'set' | 'change' | 'enter'>('none');
  const [pinInput, setPinInput] = useState(['', '', '', '']);
  const [currentPinInput, setCurrentPinInput] = useState(['', '', '', '']);
  const [pinError, setPinError] = useState(false);
  const [soundSheetVisible, setSoundSheetVisible] = useState(false);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSaveNewPin = useCallback(async () => {
    const pin = pinInput.join('');
    if (!isValidPin(pin)) return;

    const hash = await hashPin(pin);
    await savePin(hash);
    setPinMode('none');
    setPinInput(['', '', '', '']);
    Alert.alert('Başarılı', 'Acil durum PIN\'i kaydedildi.');
  }, [pinInput, savePin]);

  const handleChangePin = useCallback(async () => {
    const currentPin = currentPinInput.join('');
    const storedHash = await getStoredPinHash();
    if (!storedHash) return;

    const isValid = await verifyPin(currentPin, storedHash);
    if (!isValid) {
      setPinError(true);
      setTimeout(() => setPinError(false), 500);
      setCurrentPinInput(['', '', '', '']);
      return;
    }

    // Eski PIN doğru → yeni PIN ekranı
    setPinMode('set');
    setCurrentPinInput(['', '', '', '']);
    setPinError(false);
  }, [currentPinInput]);

  const handleClearPin = useCallback(async () => {
    Alert.alert(
      'PIN\'i Kaldır',
      'Acil durum PIN\'ini kaldırmak istediğine emin misin?',
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Kaldır',
          style: 'destructive',
          onPress: async () => {
            await clearPin();
            setPinMode('none');
            setPinInput(['', '', '', '']);
          },
        },
      ],
    );
  }, [clearPin]);

  /* ── PIN Input Renderer ─────────────────────────── */
  const renderPinBoxes = (digits: string[], onChange: (d: string[]) => void) => (
    <Row gap="sm" style={{ justifyContent: 'center' }}>
      {digits.map((d, i) => (
        <Pressable
          key={i}
          onPress={() => {
            // Her kutuya tıklandığında klavye açılsın
          }}
          style={[
            pinBoxStyles.box,
            pinError && pinBoxStyles.boxError,
          ]}
        >
          <Text variant="h2" color="textPrimary">
            {d ? '●' : ''}
          </Text>
        </Pressable>
      ))}
    </Row>
  );

  {/* ── PIN Sayısal Klavye ────────────────────────── */}
  const renderNumpad = (digits: string[], setDigits: (d: string[]) => void, onDone?: () => void) => {
    const handleKey = (key: string) => {
      const emptyIndex = digits.findIndex((d) => d === '');
      if (key === 'backspace') {
        const lastFilled = digits.map((d, i) => d !== '' ? i : -1).filter(i => i >= 0).pop() ?? -1;
        if (lastFilled >= 0) {
          const updated = [...digits];
          updated[lastFilled] = '';
          setDigits(updated);
        }
      } else if (emptyIndex >= 0 && /^\d$/.test(key)) {
        const updated = [...digits];
        updated[emptyIndex] = key;
        setDigits(updated);

        // Son kutuyu doldurduysa onDone çağır
        if (emptyIndex === 3 && onDone) {
          setTimeout(onDone, 100);
        }
      }
    };

    const keys = [
      ['1', '2', '3'],
      ['4', '5', '6'],
      ['7', '8', '9'],
      ['', '0', 'backspace'],
    ];

    return (
      <View style={numpadStyles.container}>
        {keys.map((row, ri) => (
          <Row key={ri} gap="sm" style={{ justifyContent: 'center', marginBottom: spacing.sm }}>
            {row.map((key) => (
              <Pressable
                key={key || `empty-${ri}`}
                onPress={() => key ? handleKey(key) : undefined}
                style={({ pressed }) => [
                  numpadStyles.key,
                  key === '' && numpadStyles.keyEmpty,
                  pressed && key !== '' && { opacity: 0.7 },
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
          </Row>
        ))}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header */}
        <Row gap="md" align="center" style={{ marginBottom: spacing.xl }}>
          <Pressable onPress={() => router.back()}>
            <Text variant="bodyMd" color="textSecondary">Geri</Text>
          </Pressable>
          <Text variant="h1" color="textPrimary">Ayarlar</Text>
        </Row>

        {/* SES */}
        <View style={styles.section}>
          <Text variant="labelCaps" color="textMuted" style={styles.sectionLabel}>
            SES
          </Text>
          <Pressable
            style={({ pressed }) => [styles.card, pressed && { backgroundColor: colors.surfaceElevated }]}
            onPress={() => setSoundSheetVisible(true)}
          >
            <View>
              <Text variant="bodyMd" color="textPrimary">Alarm Sesi</Text>
              <Text variant="bodySm" color="textMuted">
                {SOUND_OPTIONS.find(s => s.id === selectedSound)?.label ?? 'Varsayılan'}
              </Text>
            </View>
            <Text variant="bodySm" color="textSecondary">›</Text>
          </Pressable>
        </View>

        {/* Acil PIN */}
        <View style={styles.section}>
          <Text variant="labelCaps" color="textMuted" style={styles.sectionLabel}>
            GÜVENLİK
          </Text>
          <View style={styles.card}>
            {pinMode === 'none' && (
              <View>
                <Text variant="bodyMd" color="textPrimary" style={{ marginBottom: spacing.sm }}>
                  Acil Durum PIN'i
                </Text>
                <Text variant="bodySm" color="textMuted" style={{ marginBottom: spacing.md }}>
                  {hasPin ? 'PIN ayarlanmış durumda' : 'PIN henüz ayarlanmamış'}
                </Text>
                <Row gap="sm">
                  {!hasPin ? (
                    <Pressable
                      style={styles.pinActionBtn}
                      onPress={() => { setPinMode('set'); setPinInput(['', '', '', '']); }}
                    >
                      <Text variant="bodySm" color="accent">PIN Belirle</Text>
                    </Pressable>
                  ) : (
                    <>
                      <Pressable
                        style={styles.pinActionBtn}
                        onPress={() => { setPinMode('enter'); setCurrentPinInput(['', '', '', '']); }}
                      >
                        <Text variant="bodySm" color="accent">Değiştir</Text>
                      </Pressable>
                      <Pressable
                        style={styles.pinActionBtn}
                        onPress={handleClearPin}
                      >
                        <Text variant="bodySm" color="danger">Kaldır</Text>
                      </Pressable>
                    </>
                  )}
                </Row>
              </View>
            )}

            {pinMode === 'set' && (
              <View>
                <Text variant="bodyMd" color="textPrimary" style={{ marginBottom: spacing.sm }}>
                  {hasPin ? 'Yeni PIN Belirle' : 'PIN Belirle'}
                </Text>
                <Text variant="bodySm" color="textMuted" style={{ marginBottom: spacing.md }}>
                  4 haneli bir sayı gir
                </Text>
                {renderPinBoxes(pinInput, setPinInput)}
                {renderNumpad(pinInput, setPinInput, handleSaveNewPin)}
              </View>
            )}

            {pinMode === 'enter' && (
              <View>
                <Text variant="bodyMd" color="textPrimary" style={{ marginBottom: spacing.sm }}>
                  Mevcut PIN'i Gir
                </Text>
                {renderPinBoxes(currentPinInput, setCurrentPinInput)}
                {pinError && (
                  <Text variant="bodySm" color="danger" style={{ textAlign: 'center', marginTop: spacing.sm }}>
                    Yanlış PIN, tekrar dene
                  </Text>
                )}
                {renderNumpad(currentPinInput, setCurrentPinInput, handleChangePin)}
              </View>
            )}
          </View>
        </View>

        {/* HAKKINDA */}
        <View style={styles.section}>
          <Text variant="labelCaps" color="textMuted" style={styles.sectionLabel}>
            HAKKINDA
          </Text>
        <View style={styles.card}>
          <Row align="center" style={{ justifyContent: 'space-between' }}>
            <View>
              <Text variant="bodyMd" color="textPrimary">LibreWake</Text>
              <Text variant="bodySm" color="textMuted">v0.1.0</Text>
            </View>
            <View style={styles.badge}>
              <Text variant="bodySm" color="success">Açık Kaynak</Text>
            </View>
          </Row>
          <Text variant="bodySm" color="textMuted" style={{ marginTop: spacing.sm }}>
            Reklamsız • Ücretsiz • Offline
          </Text>
        </View>
      </View>
    </View>

      {/* Sound Bottom Sheet */}
      <BottomSheet
        visible={soundSheetVisible}
        title="ALARM SESİ"
        onClose={() => setSoundSheetVisible(false)}
      >
        {SOUND_OPTIONS.map((sound) => {
          const isSelected = sound.id === selectedSound;
          return (
            <Pressable
              key={sound.id}
              style={({ pressed }) => [
                sheetStyles.option,
                isSelected && sheetStyles.optionSelected,
                pressed && { opacity: 0.8 },
              ]}
              onPress={async () => {
                await setSelectedSound(sound.id);
                setSoundSheetVisible(false);
              }}
            >
              <Text variant="bodyMd" color={isSelected ? 'accent' : 'textPrimary'}>
                {sound.label}
              </Text>
              <Text variant="bodySm" color="textMuted">{sound.description}</Text>
            </Pressable>
          );
        })}
      </BottomSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.ink,
  },
  container: {
    flex: 1,
    paddingHorizontal: layout.edgePadding,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionLabel: {
    marginBottom: spacing.sm,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: rounded.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  pinActionBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: rounded.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  badge: {
    backgroundColor: colors.accentSoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: rounded.sm,
  },
});

const pinBoxStyles = StyleSheet.create({
  box: {
    width: 56,
    height: 56,
    borderRadius: rounded.md,
    borderWidth: 2,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  boxError: {
    borderColor: colors.danger,
  },
});

const sheetStyles = StyleSheet.create({
  option: {
    backgroundColor: colors.surface,
    borderRadius: rounded.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  optionSelected: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
});

const numpadStyles = StyleSheet.create({
  container: {
    marginTop: spacing.lg,
    alignItems: 'center',
  },
  key: {
    width: 72,
    height: 56,
    borderRadius: rounded.md,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surfaceElevated,
  },
  keyEmpty: {
    backgroundColor: 'transparent',
  },
});
