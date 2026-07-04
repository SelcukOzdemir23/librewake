import { useState, useRef, useCallback } from 'react';
import {
  View,
  ScrollView,
  TextInput,
  Pressable,
  FlatList,
  NativeSyntheticEvent,
  NativeScrollEvent,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { colors, spacing, typography, rounded, layout } from '@/src/shared/theme/tokens';
import { Text, Row, Button } from '@/src/shared/components';
import BottomSheet from '@/src/shared/components/BottomSheet';
import { useAlarmStore, ALL_DAYS, DAY_LABELS, type MissionType } from '@/src/features/alarm/store';
import type { MissionConfig } from '@/src/features/missions/engine';
import { missionRegistry } from '@/src/features/missions/engine';
import '@/src/features/missions/math';

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);
const ITEM_HEIGHT = 48;

/* ── Scroll-Wheel Picker ─────────────────────────────── */
function WheelPicker({
  data,
  value,
  onSelect,
}: {
  data: number[];
  value: number;
  onSelect: (v: number) => void;
}) {
  const flatListRef = useRef<FlatList>(null);
  const initialIndex = data.indexOf(value);

  const handleScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const index = Math.round(e.nativeEvent.contentOffset.y / ITEM_HEIGHT);
      const clampedIndex = Math.max(0, Math.min(index, data.length - 1));
      onSelect(data[clampedIndex]);
    },
    [data, onSelect],
  );

  return (
    <View style={wheelStyles.container}>
      <View style={wheelStyles.selectionHighlight} />
      <FlatList
        ref={flatListRef}
        data={data}
        keyExtractor={(item) => item.toString()}
        snapToInterval={ITEM_HEIGHT}
        decelerationRate="fast"
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
        onMomentumScrollEnd={handleScrollEnd}
        onScrollEndDrag={handleScrollEnd}
        initialScrollIndex={initialIndex}
        getItemLayout={(_, index) => ({
          length: ITEM_HEIGHT,
          offset: ITEM_HEIGHT * index,
          index,
        })}
        renderItem={({ item }) => {
          const isSelected = item === value;
          return (
            <View style={wheelStyles.item}>
              <Text
                variant="h1"
                color={isSelected ? 'accent' : 'textMuted'}
                style={[wheelStyles.itemText]}
              >
                {String(item).padStart(2, '0')}
              </Text>
            </View>
          );
        }}
        contentContainerStyle={{
          paddingTop: 3 * ITEM_HEIGHT,
          paddingBottom: 3 * ITEM_HEIGHT,
        }}
      />
    </View>
  );
}

const wheelStyles = StyleSheet.create({
  container: {
    height: 7 * ITEM_HEIGHT,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: colors.surfaceElevated,
    borderRadius: rounded.md,
  },
  selectionHighlight: {
    position: 'absolute',
    top: 3 * ITEM_HEIGHT,
    left: 0,
    right: 0,
    height: ITEM_HEIGHT,
    backgroundColor: colors.accentSoft,
    borderRadius: rounded.sm,
    zIndex: 0,
  },
  item: {
    height: ITEM_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemText: {
    textAlign: 'center',
  },
});

/* ── Day Chip ────────────────────────────────────────── */
function DayChip({
  label,
  isSelected,
  onToggle,
}: {
  label: string;
  isSelected: boolean;
  onToggle: () => void;
}) {
  return (
    <Pressable
      onPress={onToggle}
      style={({ pressed }) => [
        chipStyles.chip,
        isSelected && chipStyles.chipSelected,
        pressed && { opacity: 0.8 },
      ]}
      accessibilityLabel={label}
      accessibilityRole="switch"
      accessibilityState={{ checked: isSelected }}
    >
      <Text
        variant="bodySm"
        color={isSelected ? 'accent' : 'textMuted'}
        style={isSelected && { fontWeight: '600' }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const chipStyles = StyleSheet.create({
  chip: {
    width: 44,
    height: 44,
    borderRadius: rounded.pill,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: layout.touchTargetMin,
  },
  chipSelected: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accent,
  },
});

/* ── Create Alarm Screen ─────────────────────────────── */
export default function CreateAlarmScreen() {
  const router = useRouter();
  const addAlarm = useAlarmStore((s) => s.addAlarm);

  const [hour, setHour] = useState(7);
  const [minute, setMinute] = useState(0);
  const [label, setLabel] = useState('');
  const [repeatDays, setRepeatDays] = useState<number[]>([]);
  const [missionType, setMissionType] = useState<MissionType>('none');
  const [missionConfig, setMissionConfig] = useState<MissionConfig>({
    difficulty: 'medium',
  });

  const [sheetVisible, setSheetVisible] = useState(false);

  const toggleDay = (day: number) => {
    setRepeatDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
  };

  const allMissions = missionRegistry.getAll();
  const selectedMission = missionType !== 'none' ? missionRegistry.get(missionType) : null;

  const handleSave = () => {
    addAlarm({
      hour,
      minute,
      label,
      repeatDays,
      missionType,
      missionConfig,
      soundUri: 'default',
      isActive: true,
    });
    router.back();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.headerSection}>
          <Row gap="md" align="center">
            <Pressable onPress={() => router.back()}>
              <Text variant="bodyMd" color="textSecondary">
                Geri
              </Text>
            </Pressable>
            <Text variant="h1" color="textPrimary">
              Yeni Alarm
            </Text>
          </Row>
        </View>

        {/* SAAT */}
        <View style={styles.timePickerSection}>
          <Text variant="labelCaps" color="textMuted" style={styles.sectionLabel}>
            SAAT
          </Text>
          <Row gap="md" justify="center">
            <View style={{ flex: 1 }}>
              <WheelPicker data={HOURS} value={hour} onSelect={setHour} />
            </View>
            <View style={styles.colonSpacer}>
              <Text variant="h1" color="textPrimary">
                :
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <WheelPicker data={MINUTES} value={minute} onSelect={setMinute} />
            </View>
          </Row>
        </View>

        {/* Scrollable: ETIKET + TEKRAR + GOREV + SES */}
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
        >
          {/* ETIKET */}
          <View style={styles.section}>
            <Text variant="labelCaps" color="textMuted" style={styles.sectionLabel}>
              ETİKET
            </Text>
            <TextInput
              style={styles.input}
              value={label}
              onChangeText={setLabel}
              placeholder="Alarm adı (opsiyonel)"
              placeholderTextColor={colors.textMuted}
              maxLength={32}
            />
          </View>

          {/* TEKRAR */}
          <View style={styles.section}>
            <Text variant="labelCaps" color="textMuted" style={styles.sectionLabel}>
              TEKRAR
            </Text>
            <Row gap="sm" style={{ flexWrap: 'wrap' }}>
              {ALL_DAYS.map((day) => (
                <DayChip
                  key={day}
                  label={DAY_LABELS[day]}
                  isSelected={repeatDays.includes(day)}
                  onToggle={() => toggleDay(day)}
                />
              ))}
            </Row>
          </View>

          {/* GOREV */}
          <View style={styles.section}>
            <Text variant="labelCaps" color="textMuted" style={styles.sectionLabel}>
              GÖREV
            </Text>
            <Pressable
              style={({ pressed }) => [
                styles.missionCard,
                pressed && { opacity: 0.8 },
              ]}
              onPress={() => setSheetVisible(true)}
            >
              <View style={styles.missionCardLeft}>
                <View
                  style={[
                    styles.missionIcon,
                    missionType !== 'none' && styles.missionIconActive,
                  ]}
                >
                  <View
                    style={[
                      styles.missionIconInner,
                      missionType !== 'none' && styles.missionIconInnerActive,
                    ]}
                  />
                </View>
                <View>
                  <Text variant="bodyMd" color="textPrimary">
                    {selectedMission?.title ?? 'Görev seçilmedi'}
                  </Text>
                  <Text variant="bodySm" color="textMuted">
                    {selectedMission?.description ?? 'Alarmı kapatmak için görev yok'}
                  </Text>
                </View>
              </View>
              <Text variant="bodySm" color="textMuted">
                Değiştir
              </Text>
            </Pressable>

            {selectedMission?.SettingsComponent && missionType !== 'none' && (
              <View style={styles.missionSettingsContainer}>
                <selectedMission.SettingsComponent
                  config={missionConfig}
                  onConfigChange={setMissionConfig}
                />
              </View>
            )}
          </View>

          {/* SES */}
          <View style={styles.section}>
            <Text variant="labelCaps" color="textMuted" style={styles.sectionLabel}>
              SES
            </Text>
            <Pressable style={styles.placeholderCard}>
              <View style={styles.placeholderCardLeft}>
                <View style={styles.soundIcon}>
                  <View style={styles.soundIconWave1} />
                  <View style={styles.soundIconWave2} />
                </View>
                <Text variant="bodyMd" color="textPrimary">
                  Varsayılan
                </Text>
              </View>
              <Text variant="bodySm" color="textMuted">
                Yakında
              </Text>
            </Pressable>
          </View>
        </ScrollView>

        {/* Sticky bottom CTA */}
        <View style={styles.bottomCta}>
          <Button title="Kaydet" variant="cta" fullWidth onPress={handleSave} />
        </View>

        {/* Mission Bottom Sheet */}
        <BottomSheet
          visible={sheetVisible}
          title="GÖREV SEÇ"
          onClose={() => setSheetVisible(false)}
        >
          <Pressable
            style={({ pressed }) => [
              styles.sheetOption,
              missionType === 'none' && styles.sheetOptionSelected,
              pressed && { opacity: 0.8 },
            ]}
            onPress={() => {
              setMissionType('none');
              setMissionConfig({ difficulty: 'medium' });
              setSheetVisible(false);
            }}
          >
            <Text
              variant="bodyMd"
              color={missionType === 'none' ? 'accent' : 'textPrimary'}
            >
              Hiçbiri
            </Text>
            <Text variant="bodySm" color="textMuted">
              Alarmı direkt kapat
            </Text>
          </Pressable>

          {allMissions.map((mission) => (
            <Pressable
              key={mission.id}
              style={({ pressed }) => [
                styles.sheetOption,
                missionType === mission.id && styles.sheetOptionSelected,
                pressed && { opacity: 0.8 },
              ]}
              onPress={() => {
                setMissionType(mission.id as MissionType);
                setMissionConfig({ difficulty: 'medium' });
                setSheetVisible(false);
              }}
            >
              <Text
                variant="bodyMd"
                color={missionType === mission.id ? 'accent' : 'textPrimary'}
              >
                {mission.title}
              </Text>
              <Text variant="bodySm" color="textMuted">
                {mission.description}
              </Text>
            </Pressable>
          ))}
        </BottomSheet>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.ink,
  },
  container: {
    flex: 1,
    backgroundColor: colors.ink,
  },
  headerSection: {
    paddingHorizontal: layout.edgePadding,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  timePickerSection: {
    paddingHorizontal: layout.edgePadding,
    paddingBottom: spacing.lg,
  },
  colonSpacer: {
    paddingTop: 3 * ITEM_HEIGHT,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: layout.edgePadding,
    paddingBottom: spacing['2xl'],
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionLabel: {
    marginBottom: spacing.sm,
  },
  input: {
    height: 48,
    backgroundColor: colors.surface,
    borderRadius: rounded.sm,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    fontFamily: typography.bodyMd.fontFamily,
    fontSize: typography.bodyMd.fontSize,
    color: colors.textPrimary,
  },
  missionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: rounded.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  missionCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  missionIcon: {
    width: 32,
    height: 32,
    borderRadius: rounded.sm,
    backgroundColor: colors.accentSoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  missionIconActive: {
    backgroundColor: colors.accent,
  },
  missionIconInner: {
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: colors.accent,
  },
  missionIconInnerActive: {
    borderColor: colors.ink,
  },
  missionSettingsContainer: {
    marginTop: spacing.sm,
  },
  placeholderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: rounded.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  placeholderCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  soundIcon: {
    width: 32,
    height: 32,
    borderRadius: rounded.sm,
    backgroundColor: colors.accentSoft,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 2,
  },
  soundIconWave1: {
    width: 3,
    height: 12,
    backgroundColor: colors.accent,
    borderRadius: 1.5,
  },
  soundIconWave2: {
    width: 3,
    height: 18,
    backgroundColor: colors.accent,
    borderRadius: 1.5,
  },
  sheetOption: {
    backgroundColor: colors.surface,
    borderRadius: rounded.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  sheetOptionSelected: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
  bottomCta: {
    padding: layout.edgePadding,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.ink,
  },
});
