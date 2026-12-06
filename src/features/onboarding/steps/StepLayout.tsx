import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { spacing } from '@/src/shared/theme/tokens';
import { Button } from '@/src/shared/components/Button';
import { Text } from '@/src/shared/components/Text';

export interface StepAction {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  testID?: string;
}

export interface StepLayoutProps {
  title: string;
  body: string;
  /** Extra plain line under the body, e.g. directions after opening a settings screen. */
  note?: string | null;
  noteTone?: 'inkDim' | 'danger' | 'ready';
  children?: ReactNode;
  /** Shown above the title (the intro shows the LibreWake mark). */
  mark?: ReactNode;
  primary?: StepAction;
  secondary?: StepAction;
  quiet?: StepAction;
}

/**
 * One onboarding step per screen (002 clarification): a sentence-sized title, one or two
 * sentences of why, one main action and a quiet way out.
 */
export function StepLayout({
  title,
  body,
  note,
  noteTone = 'inkDim',
  children,
  primary,
  secondary,
  quiet,
  mark,
}: StepLayoutProps) {
  return (
    <View style={styles.wrap}>
      <View style={styles.text}>
        {mark}
        <Text variant="sentenceL" accessibilityRole="header">
          {title}
        </Text>
        <Text variant="body" color="inkDim">
          {body}
        </Text>
        {note ? (
          <Text variant="body" color={noteTone} accessibilityLiveRegion="polite">
            {note}
          </Text>
        ) : null}
        {children}
      </View>
      <View style={styles.actions}>
        {quiet ? (
          <Button
            variant="quiet"
            label={quiet.label}
            onPress={quiet.onPress}
            testID={quiet.testID}
          />
        ) : null}
        {secondary ? (
          <Button
            variant="secondary"
            label={secondary.label}
            onPress={secondary.onPress}
            disabled={secondary.disabled}
            testID={secondary.testID}
          />
        ) : null}
        {primary ? (
          <Button
            label={primary.label}
            onPress={primary.onPress}
            disabled={primary.disabled}
            testID={primary.testID}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    justifyContent: 'space-between',
  },
  text: {
    gap: spacing[4],
  },
  actions: {
    gap: spacing[3],
  },
});
