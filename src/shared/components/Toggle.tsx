import { Pressable, StyleSheet, View } from 'react-native';
import { touchTarget } from '@/src/shared/theme/tokens';
import { useTheme } from '@/src/shared/theme/useTheme';

export interface ToggleProps {
  value: boolean;
  onValueChange: (next: boolean) => void;
  accessibilityLabel: string;
  /** Track color when on; defaults to ink. Mission blocks pass their on-mission ink. */
  onColor?: string;
  testID?: string;
}

const TRACK_W = 44;
const TRACK_H = 26;
const THUMB = 20;

/** Custom switch (DESIGN.md §5): ink track when on, line when off, bg thumb. */
export function Toggle({ value, onValueChange, accessibilityLabel, onColor, testID }: ToggleProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      testID={testID}
      onPress={() => onValueChange(!value)}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value }}
      hitSlop={(touchTarget - TRACK_H) / 2}
      style={styles.hit}
    >
      <View
        style={[styles.track, { backgroundColor: value ? (onColor ?? colors.ink) : colors.line }]}
      >
        <View
          style={[styles.thumb, { backgroundColor: colors.bg }, value ? styles.on : styles.off]}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hit: {
    minWidth: touchTarget,
    minHeight: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: {
    width: TRACK_W,
    height: TRACK_H,
    borderRadius: TRACK_H / 2,
    justifyContent: 'center',
    paddingHorizontal: (TRACK_H - THUMB) / 2,
  },
  thumb: {
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
  },
  on: { alignSelf: 'flex-end' },
  off: { alignSelf: 'flex-start' },
});
