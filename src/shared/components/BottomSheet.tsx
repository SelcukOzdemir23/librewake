import { useEffect, useRef, type ReactNode } from 'react';
import {
  Animated,
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { motion, radius, spacing } from '@/src/shared/theme/tokens';
import { useTheme } from '@/src/shared/theme/useTheme';
import { Text } from './Text';
import { Button } from './Button';

export interface BottomSheetProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  /** Label of the closing button; the sheet always has one. */
  doneLabel: string;
  /** 'quiet' when the closing button is a way out rather than the main action. */
  doneVariant?: 'primary' | 'quiet';
  children: ReactNode;
  testID?: string;
}

const DISMISS_DISTANCE = 80;

/** Slot editor sheet (DESIGN.md §5): surface ground, scrim behind, back and swipe close it. */
export function BottomSheet({
  visible,
  title,
  onClose,
  doneLabel,
  doneVariant = 'primary',
  children,
  testID,
}: BottomSheetProps) {
  const { colors, reduceMotion } = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const translate = useRef(new Animated.Value(height)).current;

  useEffect(() => {
    if (!visible) return;
    translate.setValue(reduceMotion ? 0 : height);
    if (!reduceMotion) {
      Animated.timing(translate, {
        toValue: 0,
        duration: motion.standard,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, reduceMotion, height, translate]);

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy > 8 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_, g) => {
        if (g.dy > 0) translate.setValue(g.dy);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy > DISMISS_DISTANCE) {
          onClose();
        } else {
          Animated.timing(translate, {
            toValue: 0,
            duration: motion.quick,
            useNativeDriver: true,
          }).start();
        }
      },
    }),
  ).current;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.root} testID={testID}>
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]}
          onPress={onClose}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
        <Animated.View
          {...pan.panHandlers}
          accessibilityViewIsModal
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              paddingBottom: insets.bottom + spacing[5],
              transform: [{ translateY: translate }],
            },
          ]}
        >
          <View style={[styles.grabber, { backgroundColor: colors.line }]} />
          <Text variant="title" accessibilityRole="header">
            {title}
          </Text>
          <View style={styles.body}>{children}</View>
          <Button variant={doneVariant} label={doneLabel} onPress={onClose} />
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingHorizontal: spacing[5],
    paddingTop: spacing[3],
    gap: spacing[4],
  },
  grabber: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  body: {
    gap: spacing[3],
  },
});
