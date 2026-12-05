import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { radius, spacing } from '@/src/shared/theme/tokens';
import { useTheme } from '@/src/shared/theme/useTheme';
import { Text } from './Text';

export interface HoldButtonProps {
  label: string;
  accessibilityLabel: string;
  onComplete: () => void;
  durationMs?: number;
  /** 'quiet' = the emergency stop on the ring screen (DESIGN.md §5): outline, ink-dim. */
  variant?: 'primary' | 'quiet';
  testID?: string;
}

/**
 * Press and hold to confirm (clarification: hold-to-stop, ~1.5 s). Releasing early resets.
 * Screen readers trigger it with the standard activate action.
 */
export function HoldButton({
  label,
  accessibilityLabel,
  onComplete,
  durationMs = 1500,
  variant = 'primary',
  testID,
}: HoldButtonProps) {
  const quiet = variant === 'quiet';
  const { colors, reduceMotion } = useTheme();
  const progress = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const done = useRef(false);

  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    progress.stopAnimation();
    progress.setValue(0);
  };

  useEffect(() => cancel, []);

  const complete = () => {
    if (done.current) return;
    done.current = true;
    onComplete();
  };

  const start = () => {
    cancel();
    // A new hold is a new attempt (e.g. after a failed stop).
    done.current = false;
    if (!reduceMotion) {
      Animated.timing(progress, {
        toValue: 1,
        duration: durationMs,
        easing: Easing.linear,
        useNativeDriver: true,
      }).start();
    }
    timer.current = setTimeout(() => {
      timer.current = null;
      complete();
    }, durationMs);
  };

  const release = () => {
    if (timer.current) cancel();
  };

  return (
    <Pressable
      testID={testID}
      onPressIn={start}
      onPressOut={release}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === 'activate') complete();
      }}
      style={[
        styles.button,
        quiet ? [styles.quiet, { borderColor: colors.line }] : { backgroundColor: colors.ink },
      ]}
    >
      <Animated.View
        style={[
          styles.fill,
          {
            backgroundColor: quiet ? colors.line : colors.inkDim,
            transform: [{ scaleX: progress }],
          },
        ]}
      />
      <View style={styles.labelWrap} pointerEvents="none">
        <Text variant={quiet ? 'label' : 'title'} color={quiet ? 'inkDim' : 'bg'} align="center">
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 64,
    borderRadius: radius.button,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  quiet: {
    minHeight: 48,
    borderWidth: 1,
  },
  fill: {
    ...StyleSheet.absoluteFill,
    transformOrigin: 'left',
  },
  labelWrap: {
    paddingHorizontal: spacing[5],
  },
});
