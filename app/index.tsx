import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useI18n } from '@/src/shared/i18n';
import { spacing } from '@/src/shared/theme/tokens';
import { Text } from '@/src/shared/components/Text';

/** Placeholder home until User Story 1 (T043) and 3 (T056) build the real one. */
export default function Home() {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.container, { paddingTop: insets.top + spacing[6] }]}>
      <Text variant="sentenceL">{t('home.empty.title')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing[5],
  },
});
