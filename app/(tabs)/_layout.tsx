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

/**
 * One tab in the floating capsule (design pass 2026-12-06): the selected tab is an ink
 * pill with its glyph and word; the others show their glyph, and still say their word to
 * screen readers (007 FR-006).
 */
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
      <View style={[styles.pill, isFocused ? { backgroundColor: colors.ink } : null]}>
        <Glyph name={glyph} color={isFocused ? colors.bg : colors.inkDim} />
        {isFocused ? (
          <Text variant="label" color="bg" numberOfLines={1}>
            {label}
          </Text>
        ) : null}
      </View>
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
      {/* TabList must stay a direct child of Tabs, or the router finds no screens. */}
      <TabList
        style={[
          styles.capsule,
          {
            backgroundColor: colors.surface,
            borderColor: colors.line,
            marginBottom: insets.bottom + spacing[3],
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

/** The tab itself stays 48dp+ tall; the pill inside is a little smaller. */
const PILL_HEIGHT = 44;
const CAPSULE_RADIUS = 30;

const styles = StyleSheet.create({
  capsule: {
    marginHorizontal: spacing[5],
    marginTop: spacing[2],
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: CAPSULE_RADIUS,
    padding: spacing[1],
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: touchTarget + spacing[2],
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    height: PILL_HEIGHT,
    paddingHorizontal: spacing[4],
    // Exactly half the height: Android drops a radius larger than that (square pill).
    borderRadius: PILL_HEIGHT / 2,
    overflow: 'hidden',
  },
});
