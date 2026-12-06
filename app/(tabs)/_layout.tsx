import { StyleSheet, View, type PressableProps } from 'react-native';
import { TabList, TabSlot, TabTrigger, Tabs, type TabTriggerSlotProps } from 'expo-router/ui';
import { forwardRef } from 'react';
import { Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useI18n, type MessageKey } from '@/src/shared/i18n';
import { spacing, touchTarget } from '@/src/shared/theme/tokens';
import { useTheme } from '@/src/shared/theme/useTheme';
import { Glyph, type GlyphName } from '@/src/shared/components/Glyph';
import { Text } from '@/src/shared/components/Text';

type TabButtonProps = TabTriggerSlotProps & { glyph: GlyphName; label: string };

/** One tab: glyph over a word; the selected tab is ink, the others ink-dim (007 FR-006). */
const TabButton = forwardRef<View, TabButtonProps>(function TabButton(
  { glyph, label, isFocused, ...props },
  ref,
) {
  const { colors } = useTheme();
  return (
    <Pressable
      ref={ref}
      {...(props as PressableProps)}
      accessibilityRole="tab"
      accessibilityState={{ selected: !!isFocused }}
      accessibilityLabel={label}
      style={styles.tab}
    >
      <Glyph name={glyph} color={isFocused ? colors.ink : colors.inkDim} />
      <Text variant="label" color={isFocused ? 'ink' : 'inkDim'}>
        {label}
      </Text>
    </Pressable>
  );
});

const TABS: {
  name: string;
  href: '/' | '/history' | '/settings';
  glyph: GlyphName;
  label: MessageKey;
}[] = [
  { name: 'index', href: '/', glyph: 'alarm', label: 'tab.alarms' },
  { name: 'history', href: '/history', glyph: 'history', label: 'tab.history' },
  { name: 'settings', href: '/settings', glyph: 'settings', label: 'tab.settings' },
];

/** 007: Alarms · History · Settings, as a bottom tab bar. */
export default function TabsLayout() {
  const { t } = useI18n();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Tabs>
      <TabSlot />
      <TabList
        style={[
          styles.bar,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.line,
            paddingBottom: insets.bottom,
          },
        ]}
      >
        {TABS.map((tab) => (
          <TabTrigger key={tab.name} name={tab.name} href={tab.href} asChild>
            <TabButton glyph={tab.glyph} label={t(tab.label)} />
          </TabTrigger>
        ))}
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderTopWidth: 1,
  },
  tab: {
    flex: 1,
    minHeight: touchTarget + spacing[3],
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[1],
    paddingTop: spacing[2],
  },
});
