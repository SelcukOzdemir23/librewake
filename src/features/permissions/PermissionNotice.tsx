import { StyleSheet, View } from 'react-native';
import { AlarmCore, type PermissionKey } from '@/modules/alarm-core';
import { useI18n, type MessageKey } from '@/src/shared/i18n';
import { spacing } from '@/src/shared/theme/tokens';
import { Sentence } from '@/src/shared/components/Sentence';

export interface PermissionNoticeProps {
  missing: PermissionKey[];
  onOpened?: () => void;
}

/**
 * Names the most blocking missing permission in plain words, with a slot that opens the
 * matching system screen (FR-025). Plain and kind: no jokes here (DESIGN.md §6).
 */
export function PermissionNotice({ missing, onOpened }: PermissionNoticeProps) {
  const { t, sentence } = useI18n();
  const key = missing[0];
  if (!key) return null;
  return (
    <View style={styles.wrap} testID="permission-notice">
      <Sentence
        variant="body"
        color="danger"
        segments={sentence(`permission.${key}` as MessageKey)}
        slots={{
          fix: {
            text: t('permission.fix'),
            a11yLabel: t('editor.slot.fix.a11y'),
            onPress: () => {
              AlarmCore.openPermissionSettings(key)
                .then(() => onOpened?.())
                .catch(() => {
                  // No settings screen to open; the notice stays so the user still knows.
                });
            },
          },
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingVertical: spacing[2],
  },
});
