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
  testID,
}: HoldButtonProps) {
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
      style={[styles.button, { backgroundColor: colors.ink }]}
    >
      <Animated.View
        style={[
          styles.fill,
          { backgroundColor: colors.inkDim, transform: [{ scaleX: progress }] },
        ]}
      />
      <View style={styles.labelWrap} pointerEvents="none">
        <Text variant="title" color="bg" align="center">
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
  fill: {
    ...StyleSheet.absoluteFill,
    transformOrigin: 'left',
  },
  labelWrap: {
    paddingHorizontal: spacing[5],
  },
});
