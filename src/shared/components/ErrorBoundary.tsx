import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { colors, spacing, layout, rounded } from '@/src/shared/theme/tokens';
import { Text } from './Text';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

/**
 * Global Error Boundary — UI hatalarını yakalar, uygulamanın çökmesini engeller.
 */
export default class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.warn('ErrorBoundary caught:', error.message, info.componentStack);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <Text variant="h2" color="textPrimary" style={{ marginBottom: spacing.sm }}>
            Bir hata oluştu
          </Text>
          <Text
            variant="bodySm"
            color="textMuted"
            style={{ marginBottom: spacing.xl, textAlign: 'center' }}
          >
            {this.state.error?.message ?? 'Beklenmeyen bir hata meydana geldi.'}
          </Text>
          <Pressable
            style={({ pressed }) => [
              styles.button,
              pressed && { opacity: 0.8 },
            ]}
            onPress={this.handleReset}
          >
            <Text variant="bodyMd" color="accent">
              Tekrar Dene
            </Text>
          </Pressable>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.ink,
    justifyContent: 'center',
    alignItems: 'center',
    padding: layout.edgePadding,
  },
  button: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: rounded.md,
    borderWidth: 1,
    borderColor: colors.accent,
  },
});
