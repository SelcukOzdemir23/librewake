import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AlarmCore, type ReadinessFacts } from '@/modules/alarm-core';
import { useI18n, type MessageKey, type Params } from '@/src/shared/i18n';
import { spacing } from '@/src/shared/theme/tokens';
import { useTheme } from '@/src/shared/theme/useTheme';
import { Sentence } from '@/src/shared/components/Sentence';
import { Text } from '@/src/shared/components/Text';
import { formatDuration } from '@/src/features/alarm/duration';
import { evaluateReadiness, makerName, type ReadinessItem } from './evaluate';
import { requestNotifications } from './notifications';
import { requestActivity } from '@/src/features/missions/activity';

export interface ReadinessLineProps {
  facts: ReadinessFacts | null;
  now: Date;
  /** Re-read the facts after an in-app fix (FR-017). */
  onRefresh: () => void;
  /** Opens onboarding in reopen mode (autostart question, test alarm). */
  onOpenSetup: () => void;
}

type OpenItem = Extract<ReadinessItem, { kind: 'open' }>;

function sentenceFor(item: OpenItem): { key: MessageKey; params: Params; fix: MessageKey } {
  switch (item.key) {
    case 'battery':
      return { key: 'ready.battery', params: {}, fix: 'permission.fix' };
    case 'lockScreen':
      return { key: 'ready.lockScreen', params: {}, fix: 'permission.fix' };
    case 'activity':
      return { key: 'ready.activity', params: {}, fix: 'permission.fix' };
    case 'emergencyPin':
      return { key: 'ready.emergencyPin', params: {}, fix: 'ready.pinAction' };
    case 'autostart':
      return {
        key: item.autostart === 'failed' ? 'ready.autostart.failed' : 'ready.autostart.unknown',
        params: { maker: makerName(item.family) },
        fix: 'permission.fix',
      };
    case 'volume':
      return {
        key: 'ready.volume',
        params: { percent: item.percent ?? 0 },
        fix: 'ready.volumeAction',
      };
    default:
      return { key: `permission.${item.key}` as MessageKey, params: {}, fix: 'permission.fix' };
  }
}

/**
 * The home readiness line (002 US4, DESIGN.md §5): always one sentence. Ready, with the
 * last test; or the single most important problem with one fix. Hidden when unknown.
 */
export function ReadinessLine({ facts, now, onRefresh, onOpenSetup }: ReadinessLineProps) {
  const i18n = useI18n();
  const { t, sentence } = i18n;
  const { colors } = useTheme();
  const item = evaluateReadiness(facts);
  if (!item) return null;

  if (item.kind === 'ready') {
    const text =
      item.lastTestAt != null
        ? t('ready.okTested', { duration: formatDuration(i18n, now.getTime() - item.lastTestAt) })
        : t('ready.ok');
    return (
      <View style={styles.ready} testID="readiness-line" accessible accessibilityLabel={text}>
        <View style={[styles.dot, { backgroundColor: colors.ready }]} />
        <Text variant="label" color="ready" style={styles.readyText}>
          {text}
        </Text>
      </View>
    );
  }

  if (item.kind === 'suggestTest') {
    return (
      <View testID="readiness-line">
        <Sentence
          variant="body"
          segments={sentence('ready.suggestTest')}
          slots={{
            fix: {
              text: t('ready.testAction'),
              a11yLabel: t('ready.testAction'),
              onPress: onOpenSetup,
            },
          }}
        />
      </View>
    );
  }

  if (item.kind === 'testPending') {
    const at = new Date(item.at);
    const text = t('ready.testPending', {
      time: i18n.formatTime(at.getHours(), at.getMinutes()),
      ...i18n.timeParams(at.getHours(), at.getMinutes()),
    });
    return (
      <View style={styles.ready} testID="readiness-line" accessible accessibilityLabel={text}>
        <Text variant="label" color="inkDim" style={styles.readyText}>
          {text}
        </Text>
      </View>
    );
  }

  const { key, params, fix } = sentenceFor(item);
  const act = async () => {
    try {
      if (item.key === 'autostart') {
        onOpenSetup();
        return;
      }
      if (item.key === 'emergencyPin') {
        router.push('/pin');
        return;
      }
      if (item.key === 'volume') {
        try {
          await AlarmCore.raiseAlarmVolume();
        } catch {
          await AlarmCore.openReadinessFix('volume');
        }
        return;
      }
      if (item.key === 'notifications' && (await requestNotifications()) === 'granted') return;
      // 003 FR-018: ask in place; after a permanent refusal open the app's settings.
      if (item.key === 'activity' && (await requestActivity()) !== 'blocked') return;
      await AlarmCore.openReadinessFix(item.key);
    } catch {
      // Nothing could be opened; the line stays so the user still knows.
    } finally {
      onRefresh();
    }
  };

  return (
    <View testID="readiness-line">
      <Sentence
        variant="body"
        color="danger"
        segments={sentence(key, params)}
        slots={{
          fix: { text: t(fix), a11yLabel: t('editor.slot.fix.a11y'), onPress: () => void act() },
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  ready: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  readyText: {
    flex: 1,
  },
});
