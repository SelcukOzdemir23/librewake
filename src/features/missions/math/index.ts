import { missionRegistry } from '@/src/features/missions/engine';
import MathMissionSettings from './MathMissionSettings';
import MathMissionRing from './MathMissionRing';

missionRegistry.register({
  id: 'math',
  title: 'Matematik',
  description: '3 soru çöz',
  SettingsComponent: MathMissionSettings,
  RingComponent: MathMissionRing,
});

export { MathMissionSettings, MathMissionRing };
