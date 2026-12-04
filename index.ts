import 'expo-router/entry';
import { AppRegistry } from 'react-native';
import RingRoot from './src/features/ring/RingRoot';

// Second React root, mounted by the native RingActivity (research R6).
AppRegistry.registerComponent('LibreWakeRing', () => RingRoot);
