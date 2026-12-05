/**
 * Mission defaults, colors, glyphs and words (003 FR-001..003, FR-007, DESIGN.md §2, §5).
 * Color and glyph always come with the mission named in words.
 */
import type { MathDifficulty, Mission, MissionType } from '@/modules/alarm-core';
import type { I18n } from '@/src/shared/i18n';
import type { ColorName } from '@/src/shared/theme/tokens';
import type { GlyphName } from '@/src/shared/components/Glyph';

export const MISSION_TYPES: readonly MissionType[] = ['none', 'light', 'math', 'step'];
export const DIFFICULTIES: readonly MathDifficulty[] = ['easy', 'medium', 'hard'];

/** One example per level, shown under the difficulty choice (FR-010). */
export const DIFFICULTY_EXAMPLE: Record<MathDifficulty, string> = {
  easy: '47 + 28',
  medium: '14 × 7 + 12',
  hard: '37 × 24',
};

/** A mission of [type] with its default settings (FR-002, FR-003). */
export function defaultMission(type: MissionType): Mission {
  switch (type) {
    case 'none':
      return { type: 'none' };
    case 'light':
      return { type: 'light' };
    case 'math':
      return { type: 'math', difficulty: 'medium', count: 3 };
    case 'step':
      return { type: 'step', steps: 30 };
  }
}

export function missionColor(type: Exclude<MissionType, 'none'>): ColorName {
  return type === 'light' ? 'missionLight' : type === 'math' ? 'missionMath' : 'missionStep';
}

export function missionGlyph(type: Exclude<MissionType, 'none'>): GlyphName {
  return type;
}

/** The editor sentence slot: "ışığı açınca sus", "stop after 3 sums". */
export function describeMissionSlot(i18n: I18n, mission: Mission): string {
  switch (mission.type) {
    case 'none':
      return i18n.t('editor.mission.none');
    case 'light':
      return i18n.t('editor.mission.light');
    case 'math':
      return i18n.t('editor.mission.math', { count: mission.count });
    case 'step':
      return i18n.t('editor.mission.step', { steps: mission.steps });
  }
}

/** The home block detail: "ışığı açınca susar"; null for no mission. */
export function describeMissionBlock(i18n: I18n, mission: Mission): string | null {
  switch (mission.type) {
    case 'none':
      return null;
    case 'light':
      return i18n.t('block.mission.light');
    case 'math':
      return i18n.t('block.mission.math', { count: mission.count });
    case 'step':
      return i18n.t('block.mission.step', { steps: mission.steps });
  }
}
