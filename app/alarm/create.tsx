import { View, Text, StyleSheet } from 'react-native';
import { colors, spacing, typography } from '@/src/shared/theme/tokens';

export default function CreateAlarmScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>SAAT</Text>
        <Text style={styles.placeholder}>Zaman seçici burada olacak</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>ETİKET</Text>
        <Text style={styles.placeholder}>İsim girişi burada olacak</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>TEKRAR</Text>
        <Text style={styles.placeholder}>Gün seçici burada olacak</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>GÖREV</Text>
        <Text style={styles.placeholder}>Görev seçici burada olacak</Text>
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
  placeholder: {
    fontFamily: typography.bodyMd.fontFamily,
    fontSize: typography.bodyMd.fontSize,
    color: colors.textSecondary,
  },
});
