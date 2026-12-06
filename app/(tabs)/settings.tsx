import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useI18n, type MessageKey } from '@/src/shared/i18n';
import { spacing, touchTarget } from '@/src/shared/theme/tokens';
import { useTheme } from '@/src/shared/theme/useTheme';
import { BottomSheet } from '@/src/shared/components/BottomSheet';
import { Text } from '@/src/shared/components/Text';
import { PinSetup } from '@/src/features/emergency/PinSetup';

function Item({
  title,
  hint,
  onPress,
  testID,
}: {
  title: MessageKey;
  hint: MessageKey;
  onPress: () => void;
  testID: string;
}) {
  const { t } = useI18n();
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityHint={t(hint)}
      style={[styles.item, { borderBottomColor: colors.line }]}
      testID={testID}
    >
      <Text variant="title">{t(title)}</Text>
      <Text variant="body" color="inkDim">
        {t(hint)}
      </Text>
    </Pressable>
  );
}

/** 007 FR-008: a small settings screen that later settings can grow into. */
export default function SettingsScreen() {
  const { t } = useI18n();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [pin, setPin] = useState(false);
  const version = Constants.expoConfig?.version ?? '';

  return (
    <View
      style={[styles.screen, { backgroundColor: colors.bg, paddingTop: insets.top + spacing[6] }]}
    >
      <ScrollView contentContainerStyle={styles.body}>
        <Text variant="title" accessibilityRole="header">
          {t('settings.title')}
        </Text>
        <Item
          title="settings.setup"
          hint="settings.setup.hint"
          onPress={() => router.push({ pathname: '/onboarding', params: { mode: 'reopen' } })}
          testID="settings-setup"
        />
        <Item
          title="settings.pin"
          hint="settings.pin.hint"
          onPress={() => setPin(true)}
          testID="settings-pin"
        />
        <View style={styles.about}>
          <Text variant="title">{t('settings.about')}</Text>
          <Text variant="body" color="inkDim" testID="settings-about">
            {t('settings.about.body', { version })}
          </Text>
        </View>
      </ScrollView>
      <BottomSheet
        visible={pin}
        title={t('settings.pin')}
        doneLabel={t('pin.cancel')}
        doneVariant="quiet"
        onClose={() => setPin(false)}
      >
        <PinSetup
          mode="change"
          onDone={() => setPin(false)}
          onCancel={() => setPin(false)}
          showCancel={false}
          showTitle={false}
        />
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  body: { paddingHorizontal: spacing[5], gap: spacing[2] },
  item: {
    minHeight: touchTarget + spacing[4],
    justifyContent: 'center',
    gap: spacing[1],
    paddingVertical: spacing[3],
    borderBottomWidth: 1,
  },
  about: { gap: spacing[1], marginTop: spacing[6] },
});
