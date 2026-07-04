# LibreWake

**A free, open-source, ad-free alarm clock that actually gets you out of bed.**

LibreWake is a privacy-first alarm application built with React Native and Expo. No ads, no tracking, no premium paywalls, no internet connection required. Just an alarm that works — and forces you to wake up.

## Features

- **Mission-Based Alarms:** Dismiss your alarm by completing a task:
  - **Photo Mission:** Take a photo of a pre-registered spot (e.g., your bathroom sink)
  - **Step Mission:** Walk a set number of steps to prove you're up
  - **Math Mission:** Solve math problems before the alarm stops
- **Anti-Half-Awake:** A 15-second post-mission screen prevents you from crawling back to bed
- **Emergency Override:** PIN-protected bypass for genuine emergencies
- **Boot Persistence:** Alarms survive device restarts
- **Exact Alarm Scheduling:** Alarms fire precisely, even when the app is killed (Android 14+)
- **Custom Sounds:** Choose your own alarm sound
- **100% Offline:** Zero analytics, zero trackers, zero network calls
- **Dark Mode First:** Designed for midnight eyes

## Tech Stack

- React Native + Expo (Prebuild)
- TypeScript
- Zustand (State Management)
- Expo Router (Navigation)
- react-native-alarmageddon (Native alarm scheduling)
- expo-camera, expo-sensors, expo-audio

## Philosophy

Alarmy is great, but it's bloated with ads, premium features, and tracking. LibreWake takes the core idea — alarms that make you think — and strips away everything else. No account, no subscription, no nonsense.

## License

MIT — Free as in freedom.
