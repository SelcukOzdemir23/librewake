import { Component, type ErrorInfo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useI18n } from '@/src/shared/i18n';
import { spacing } from '@/src/shared/theme/tokens';
import { useTheme } from '@/src/shared/theme/useTheme';
import { Button } from './Button';
import { Text } from './Text';

function CrashScreen({ onRetry }: { onRetry: () => void }) {
  const { t } = useI18n();
  const { colors } = useTheme();
  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <Text variant="sentenceL" accessibilityRole="header">
        {t('crash.title')}
      </Text>
      <Text variant="body" color="inkDim">
        {t('crash.body')}
      </Text>
      <Button label={t('crash.retry')} onPress={onRetry} />
    </View>
  );
}

interface State {
  hasError: boolean;
}

/**
 * Catches render errors so a UI bug never hides the app. Alarms live natively and keep
 * ringing regardless. The error is reported to the console for development.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // eslint-disable-next-line no-console
    console.error('Render error', error, info.componentStack);
  }

  private reset = () => this.setState({ hasError: false });

  render() {
    return this.state.hasError ? <CrashScreen onRetry={this.reset} /> : this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing[5],
    gap: spacing[4],
  },
});
