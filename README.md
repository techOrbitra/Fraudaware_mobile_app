# FraudAware Mobile

The FraudAware app for **Android** (first) and **iOS**: real scam stories shared by the community, in an Instagram-style app. One codebase built with **Expo SDK 58 (React Native 0.88, TypeScript, Expo Router)**. It talks to the same Node API as the website (`Fraud_Aware/backend`).

## Screens

| Tab | What it does |
| --- | --- |
| **Home** | Feed of stories with story rings on top (awareness alerts + trending scam types), double-tap to mark helpful, carousel photos, voice notes, "Me too", repost, save, share. Amplified posts are mixed in at slots 2, 6 and 10 like the web. |
| **Search** | Search stories and **check a number, UPI ID, email or link** against community reports. Category chips and an Explore-style 3-column grid. |
| **+ New story** | Screenshots/videos (up to 6), heading, what happened, **voice note** recording, scammer's details, money lost. Warns while typing if it sees card / Aadhaar / PAN / OTP. |
| **Alerts** | Moderator alerts grouped like Instagram's activity screen, plus a one-tap call to the 1930 helpline. |
| **Profile** | Avatar with ring, counters, badges (spotted, flagged, me too, replies), grid of stories and reposts, saved, log out. |

Also: full-screen **story viewer** per scam type (progress bars, tap left/right, hold to pause), story details, comments sheet, other users' profiles, scam-check page per identifier, sign in / sign up. Light and dark mode follow the phone setting.

## Setup

Requirements: Node 22.13+ (Expo warns on older), JDK 17, Android SDK (`ANDROID_HOME`).

```powershell
npm install
copy .env.example .env   # then set EXPO_PUBLIC_API_URL
```

`EXPO_PUBLIC_API_URL` is where the backend runs:

- Android emulator: `http://10.0.2.2:4000` (default if unset)
- Real phone on the same Wi-Fi: `http://<your PC's LAN IP>:4000`
- Production: your deployed API over `https://`

Upload URLs that the server saves as `localhost` are rewritten to this address automatically.

## Run

```powershell
npx expo run:android      # builds a dev app and installs it on a connected phone/emulator
npx expo start --web      # quick look in the browser
```

## Build an APK

```powershell
npx expo prebuild --platform android
cd android
.\gradlew.bat assembleRelease
```

The APK is written to `android/app/build/outputs/apk/release/app-release.apk`. It is signed with the debug key: fine for testing, but create a release keystore (or use `npx eas-cli build -p android`) before publishing to Play Store.

`android/` and `ios/` are generated from `app.json` and are not committed. Change native settings in `app.json`, then re-run prebuild.

## iOS

The code is already cross-platform. To build for iOS, use a Mac (`npx expo run:ios`) or EAS cloud builds (`npx eas-cli build -p ios`). The bundle id is `com.techorbitra.fraudaware`.

## Project layout

```
src/
  app/            screens (Expo Router: every file is a route)
    (tabs)/       Home, Search, New story, Alerts, Profile + custom tab bar
    post/ comments/ user/ check/ story/   detail screens
  components/     post card, media carousel, voice player, bottom sheet, UI kit
  lib/            API client, auth (token in SecureStore), theme, formatting
```

Brand colours come from `Fraud_Aware/brand/tokens.css`.

## Checks

```powershell
npx tsc --noEmit
npx expo lint
npx expo-doctor
```
