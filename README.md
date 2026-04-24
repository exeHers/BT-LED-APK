# BT-LED-APK
Production-oriented Expo React Native Android app for syncing BLE LED strip controllers to internal device audio in realtime.

## Features

- Premium dark metallic UI with neon accents and tactical controls
- Internal audio capture via Android `AudioPlaybackCapture` with optional app UID targeting
- Native FFT pipeline for Sub-Bass (20-60Hz), Punch (60-250Hz), and Treble (4kHz+)
- Native foreground service loop for low-latency audio processing and BLE payload delivery
- BLE command framing (`0x7E ... 0xEF`) with configurable update rate
- Granular runtime toggles (audio, BLE, daemon, glitch mode, killswitch, websocket switch)
- Dirty 808 threshold slider, frequency selector, color engine modes
- Flashbang override and stealth killswitch controls
- MMKV-backed persistent settings and preset profiles
- Live Sync Health strip (BLE status, audio status, last config update timestamp)

## Tech Stack

- Expo SDK 54 + React Native 0.81
- Reanimated 4
- Zustand + MMKV
- react-native-ble-plx
- Kotlin native module + Android foreground service

## Project Structure

- `App.tsx` - app root, navigation, and live sync bridge
- `src/app` - dashboard/settings/presets screens
- `src/components` - UI controls and sync health strip
- `src/state` - persisted settings store and storage adapter
- `src/services` - native bridge and sync orchestration
- `src/theme` - palette and spacing tokens
- `android/app/src/main/java/com/donov/btledapk/AudioSyncModule.kt` - React Native bridge (media projection, sync config, installed-app scan)
- `android/app/src/main/java/com/donov/btledapk/audio/` - foreground `AudioSyncService`, `AudioPlaybackEngine` (playback capture + FFT), BLE GATT writer, LED framing

## Requirements

- Node.js 20+
- Android SDK installed (Windows expected path used in `android/local.properties`)
- Java 17+

## Install

```bash
npm install
```

## Run (Development)

```bash
npm run android
```

## Quality Checks

```bash
npm run typecheck
npm run lint
```

## Build Release APK

```bash
cd android
./gradlew.bat :app:assembleRelease
```

Release APK output:

`android/app/build/outputs/apk/release/app-release.apk`

## Notes

- The native audio/BLE loop runs in Android foreground service for better lock-screen/background stability.
- If release builds fail due local Android setup, verify SDK path in `android/local.properties`.
