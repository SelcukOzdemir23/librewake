import { View, Text, StyleSheet } from 'react-native';
import { colors, typography } from '@/src/shared/theme/tokens';
import { AlarmList } from '@/src/features/alarm/components/AlarmList';

export default function IndexScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.label}>ALARM</Text>
        <Text style={styles.clock}>{new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</Text>
      </View>
      <AlarmList />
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
  header: {
    marginBottom: 32,
  },
  label: {
    fontFamily: typography.labelCaps.fontFamily,
    fontSize: typography.labelCaps.fontSize,
    fontWeight: typography.labelCaps.fontWeight,
    letterSpacing: typography.labelCaps.letterSpacing,
    color: colors.textMuted,
    marginBottom: 4,
  },
  clock: {
    fontFamily: typography.clockDisplay.fontFamily,
    fontSize: typography.clockDisplay.fontSize,
    fontWeight: typography.clockDisplay.fontWeight,
    lineHeight: typography.clockDisplay.lineHeight,
    letterSpacing: typography.clockDisplay.letterSpacing,
    color: colors.textPrimary,
  },
});
