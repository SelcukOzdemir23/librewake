import { View, Text, StyleSheet } from 'react-native';
import { colors, spacing, typography } from '@/src/shared/theme/tokens';

export default function SettingsScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.screenTitle}>Ayarlar</Text>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>SES</Text>
        <View style={styles.card}>
          <Text style={styles.cardText}>Alarm sesi seçimi</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>GÜVENLİK</Text>
        <View style={styles.card}>
          <Text style={styles.cardText}>Acil durum PIN'i ayarla</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>HAKKINDA</Text>
        <View style={styles.card}>
          <Text style={styles.cardText}>LibreWake v0.1.0</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.ink,
    paddingHorizontal: 24,
    paddingTop: 60,
  },
  screenTitle: {
    fontFamily: typography.h1.fontFamily,
    fontSize: typography.h1.fontSize,
    fontWeight: typography.h1.fontWeight,
    color: colors.textPrimary,
    marginBottom: spacing.xl,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionLabel: {
    fontFamily: typography.labelCaps.fontFamily,
    fontSize: typography.labelCaps.fontSize,
    fontWeight: typography.labelCaps.fontWeight,
    letterSpacing: typography.labelCaps.letterSpacing,
    color: colors.textMuted,
    marginBottom: spacing.sm,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: spacing.md,
  },
  cardText: {
    fontFamily: typography.bodyMd.fontFamily,
    fontSize: typography.bodyMd.fontSize,
    color: colors.textPrimary,
  },
});
