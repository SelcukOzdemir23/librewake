import { ScrollView, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing } from '@/src/shared/theme/tokens';
import { useTheme } from '@/src/shared/theme/useTheme';
import { PinSetup } from '@/src/features/emergency/PinSetup';

/** 005 FR-005: the readiness fix for a missing emergency PIN. */
export default function PinScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={[
        styles.body,
        { paddingTop: insets.top + spacing[6], paddingBottom: insets.bottom + spacing[5] },
      ]}
    >
      <PinSetup mode="new" onDone={close} onCancel={close} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: spacing[5] },
});
