import { useState, useEffect, useRef } from 'react';
import {
  View,
  Animated,
  BackHandler,
  StyleSheet,
} from 'react-native';
import { colors, spacing } from '@/src/shared/theme/tokens';
import { Text } from '@/src/shared/components';

interface AntiHalfAwakeProps {
  duration?: number;
  onComplete: () => void;
}

/**
 * Anti-Half-Awake Bekleme Ekranı
 *
 * PRD US-3.5: Görev tamamlandıktan sonra 15 saniye bekleme.
 * Kullanıcı geri tuşuna basamaz (BackHandler.addListener).
 */
export default function AntiHalfAwake({ duration = 15, onComplete }: AntiHalfAwakeProps) {
  const [countdown, setCountdown] = useState(duration);
  const dotOpacity = useRef(new Animated.Value(0.4)).current;
  const countdownRef = useRef(duration);

  /* ── Geri sayım ────────────────────────────────────── */
  useEffect(() => {
    countdownRef.current = duration;
    setCountdown(duration);

    const interval = setInterval(() => {
      countdownRef.current -= 1;
      setCountdown(countdownRef.current);

      if (countdownRef.current <= 0) {
        clearInterval(interval);
        onComplete();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [duration, onComplete]);

  /* ── Pulsing dot animasyonu (1s döngü) ─────────────── */
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(dotOpacity, {
          toValue: 1.0,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(dotOpacity, {
          toValue: 0.4,
          duration: 500,
          useNativeDriver: true,
        }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [dotOpacity]);

  /* ── BackHandler engelleme ─────────────────────────── */
  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      return true; // Geri tuşunu engelle
    });
    return () => backHandler.remove();
  }, []);

  return (
    <View style={styles.container}>
      <Text variant="h2" color="textPrimary" style={{ marginBottom: spacing.md }}>
        Uyanık mısın?
      </Text>

      {/* Geri sayım */}
      <Text
        variant="bodySm"
        color={countdown <= 5 ? 'textSecondary' : 'textMuted'}
        style={{ marginBottom: spacing.xl }}
      >
        {countdown}
      </Text>

      {/* Pulsing dot */}
      <Animated.View
        style={[styles.dot, { opacity: dotOpacity }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.ink,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accent,
  },
});
