import { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  TextInput,
  Animated,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { colors, spacing, typography, rounded } from '@/src/shared/theme/tokens';
import { Text, Button } from '@/src/shared/components';
import type { MissionRingProps } from '@/src/features/missions/engine';
import { generateQuestions } from './questions';
import type { Question } from './questions';

const TOTAL_QUESTIONS = 3;

export default function MathMissionRing({ config, onComplete }: MissionRingProps) {
  const [questions] = useState<Question[]>(() =>
    generateQuestions(config.difficulty ?? 'medium', TOTAL_QUESTIONS),
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [isCorrect, setIsCorrect] = useState(false);
  const [showAntiHalfAwake, setShowAntiHalfAwake] = useState(false);

  const shakeAnim = useRef(new Animated.Value(0)).current;
  const inputRef = useRef<TextInput>(null);

  const currentQuestion = questions[currentIndex];

  /* ── Shake animasyonu (200ms / 8px) ──────────────── */
  const shake = useCallback(() => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 8, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -8, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 6, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  }, [shakeAnim]);

  const handleSubmit = useCallback(() => {
    const userAnswer = parseInt(answer, 10);
    if (isNaN(userAnswer)) return;

    if (userAnswer === currentQuestion.answer) {
      // Doğru!
      if (currentIndex < TOTAL_QUESTIONS - 1) {
        setCurrentIndex((i) => i + 1);
        setAnswer('');
        setIsCorrect(false);
        inputRef.current?.focus();
      } else {
        // Tüm sorular bitti → Anti-Half-Awake ekranı
        setShowAntiHalfAwake(true);
        setIsCorrect(true);
      }
    } else {
      // Yanlış
      setWrongAttempts((a) => a + 1);
      shake();
      setAnswer('');
    }
  }, [answer, currentQuestion, currentIndex, shake]);

  /* ── Anti-Half-Awake: 3 saniye bekleme ───────────── */
  useEffect(() => {
    if (showAntiHalfAwake) {
      const timer = setTimeout(() => {
        onComplete();
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [showAntiHalfAwake, onComplete]);

  /* ── Klavye auto-focus ───────────────────────────── */
  useEffect(() => {
    if (!showAntiHalfAwake) {
      const t = setTimeout(() => inputRef.current?.focus(), 300);
      return () => clearTimeout(t);
    }
  }, [currentIndex, showAntiHalfAwake]);

  if (showAntiHalfAwake) {
    return (
      <View style={styles.container}>
        <View style={styles.centerContent}>
          <Text variant="h1" color="accent" style={styles.antiText}>
            Uyanık mısın?
          </Text>
          <Text variant="bodyMd" color="textSecondary" style={styles.antiSubtext}>
            Tüm soruları doğru cevapladın! 🧮
          </Text>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.centerContent}>
        <Text variant="labelCaps" color="textMuted" style={styles.questionCounter}>
          SORU {currentIndex + 1}/{TOTAL_QUESTIONS}
        </Text>

        <Animated.View style={{ transform: [{ translateX: shakeAnim }] }}>
          <Text variant="h1" color="textPrimary" style={styles.questionText}>
            {currentQuestion?.text}
          </Text>
        </Animated.View>

        <TextInput
          ref={inputRef}
          style={[
            styles.input,
            wrongAttempts > 0 && styles.inputError,
          ]}
          value={answer}
          onChangeText={setAnswer}
          keyboardType="number-pad"
          placeholder="?"
          placeholderTextColor={colors.textMuted}
          maxLength={6}
          returnKeyType="done"
          onSubmitEditing={handleSubmit}
        />

        {wrongAttempts > 0 && (
          <Text variant="bodySm" color="danger" style={styles.errorHint}>
            Yanlış cevap! Tekrar dene.
          </Text>
        )}

        <Button
          title="Kontrol Et"
          variant="cta"
          style={styles.submitButton}
          onPress={handleSubmit}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.ink,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerContent: {
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  questionCounter: {
    marginBottom: spacing.md,
  },
  questionText: {
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  input: {
    width: 120,
    height: 64,
    backgroundColor: colors.surfaceElevated,
    borderRadius: rounded.md,
    borderWidth: 2,
    borderColor: colors.border,
    color: colors.textPrimary,
    fontSize: typography.h1.fontSize,
    fontFamily: typography.h1.fontFamily,
    fontWeight: typography.h1.fontWeight,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  inputError: {
    borderColor: colors.danger,
  },
  errorHint: {
    marginBottom: spacing.md,
  },
  submitButton: {
    minWidth: 160,
  },
  antiText: {
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  antiSubtext: {
    textAlign: 'center',
  },
});
