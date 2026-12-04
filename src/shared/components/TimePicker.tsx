import { useEffect, useRef } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  type AccessibilityActionEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { radius, spacing, touchTarget } from '@/src/shared/theme/tokens';
import { useTheme } from '@/src/shared/theme/useTheme';
import { Text } from './Text';

const ITEM = touchTarget;
const VISIBLE = 3;

interface ColumnProps<T> {
  values: T[];
  selected: T;
  format: (value: T) => string;
  onChange: (value: T) => void;
  label: string;
  testID?: string;
}

/** One scroll-snapping column; adjustable for screen readers (swipe up/down). */
function Column<T>({ values, selected, format, onChange, label, testID }: ColumnProps<T>) {
  const ref = useRef<ScrollView>(null);
  const index = Math.max(0, values.indexOf(selected));

  useEffect(() => {
    ref.current?.scrollTo({ y: index * ITEM, animated: false });
  }, [index]);

  const settle = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.y / ITEM);
    const next = values[Math.min(values.length - 1, Math.max(0, i))];
    if (next !== selected) onChange(next);
  };

  const onAction = (e: AccessibilityActionEvent) => {
    const step = e.nativeEvent.actionName === 'increment' ? 1 : -1;
    const next = values[(index + step + values.length) % values.length];
    onChange(next);
  };

  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: format(selected) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={onAction}
      style={styles.column}
    >
      <ScrollView
        ref={ref}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM}
        decelerationRate="fast"
        onMomentumScrollEnd={settle}
        onScrollEndDrag={(e) => {
          // Slow drags end without momentum; settle on them too.
          if (Math.abs(e.nativeEvent.velocity?.y ?? 0) < 0.05) settle(e);
        }}
        contentContainerStyle={styles.content}
        importantForAccessibility="no-hide-descendants"
      >
        {values.map((value) => (
          <View key={String(value)} style={styles.item}>
            <Text variant="timeL" color={value === selected ? 'ink' : 'inkDim'} align="center">
              {format(value)}
            </Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

export interface TimePickerProps {
  hour: number;
  minute: number;
  uses24h: boolean;
  onChange: (hour: number, minute: number) => void;
  labels: { hour: string; minute: string; period: string; am: string; pm: string };
}

const HOURS_24 = Array.from({ length: 24 }, (_, i) => i);
const HOURS_12 = Array.from({ length: 12 }, (_, i) => i + 1);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);
const pad = (n: number) => String(n).padStart(2, '0');

/** Hour and minute columns, plus AM/PM in 12-hour mode (FR-029). */
export function TimePicker({ hour, minute, uses24h, onChange, labels }: TimePickerProps) {
  const { colors } = useTheme();
  const isPm = hour >= 12;
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  const from12 = (h12: number, pm: boolean) => (h12 % 12) + (pm ? 12 : 0);

  return (
    <View style={styles.row}>
      <View style={[styles.band, { borderColor: colors.line }]} pointerEvents="none" />
      {uses24h ? (
        <Column
          testID="time-hour"
          values={HOURS_24}
          selected={hour}
          format={pad}
          label={labels.hour}
          onChange={(h) => onChange(h, minute)}
        />
      ) : (
        <Column
          testID="time-hour"
          values={HOURS_12}
          selected={hour12}
          format={String}
          label={labels.hour}
          onChange={(h) => onChange(from12(h, isPm), minute)}
        />
      )}
      <Text variant="timeL" color="inkDim" accessibilityElementsHidden>
        :
      </Text>
      <Column
        testID="time-minute"
        values={MINUTES}
        selected={minute}
        format={pad}
        label={labels.minute}
        onChange={(m) => onChange(hour, m)}
      />
      {uses24h ? null : (
        <Column
          testID="time-period"
          values={[false, true]}
          selected={isPm}
          format={(pm) => (pm ? labels.pm : labels.am)}
          label={labels.period}
          onChange={(pm) => onChange(from12(hour12, pm), minute)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[3],
    height: ITEM * VISIBLE,
  },
  band: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: ITEM,
    height: ITEM,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderRadius: radius.none,
  },
  column: {
    height: ITEM * VISIBLE,
    width: 72,
  },
  content: {
    paddingVertical: ITEM,
  },
  item: {
    height: ITEM,
    justifyContent: 'center',
  },
});
