import { missionRegistry } from '@/src/features/missions/engine';
import PhotoMissionSettings from './PhotoMissionSettings';
import PhotoMissionRing from './PhotoMissionRing';

missionRegistry.register({
  id: 'photo',
  title: 'Fotoğraf',
  description: 'Referans fotoğrafı eşleştir',
  SettingsComponent: PhotoMissionSettings,
  RingComponent: PhotoMissionRing,
});

export { PhotoMissionSettings, PhotoMissionRing };
