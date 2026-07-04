import { useRef, useEffect } from 'react';
import {
  View,
  Modal,
  Animated,
  Pressable,
  Dimensions,
  StyleSheet,
} from 'react-native';
import { colors, spacing, rounded } from '@/src/shared/theme/tokens';
import { Text } from './Text';

interface BottomSheetProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

const SHEET_HEIGHT = Dimensions.get('window').height * 0.6;

export default function BottomSheet({ visible, title, onClose, children }: BottomSheetProps) {
  const translateY = useRef(new Animated.Value(SHEET_HEIGHT)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: SHEET_HEIGHT,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, translateY, backdropOpacity]);

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Animated.View
          style={[
            styles.backdrop,
            { opacity: backdropOpacity.interpolate({ inputRange: [0, 1], outputRange: [0, 0.8] }) },
          ]}
        >
          <Pressable style={styles.backdropPress} onPress={onClose} />
        </Animated.View>

        <Animated.View
          style={[
            styles.sheet,
            { transform: [{ translateY }] },
          ]}
        >
          <View style={styles.handle} />
          <Text variant="labelCaps" color="textMuted" style={styles.title}>
            {title}
          </Text>
          <View style={styles.content}>
            {children}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  backdropPress: {
    flex: 1,
  },
  sheet: {
    backgroundColor: colors.surfaceElevated,
    borderTopLeftRadius: rounded.lg,
    borderTopRightRadius: rounded.lg,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing['2xl'],
    maxHeight: SHEET_HEIGHT,
  },
  handle: {
    width: 36,
    height: 4,
    backgroundColor: colors.borderStrong,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  title: {
    marginBottom: spacing.lg,
  },
  content: {
    flex: 1,
  },
});
