import { missionRegistry } from '@/src/features/missions/engine';
import StepMissionSettings from './StepMissionSettings';
import StepMissionRing from './StepMissionRing';

missionRegistry.register({
  id: 'step',
  title: 'Adım',
  description: 'Hedef adıma ulaş',
  SettingsComponent: StepMissionSettings,
  RingComponent: StepMissionRing,
});

export { StepMissionSettings, StepMissionRing };
