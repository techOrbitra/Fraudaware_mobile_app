# FraudAware Mobile

The FraudAware app for **Android** (first) and **iOS**: real scam stories shared by the community so others can spot scams in time. One codebase built with **Expo SDK 58 (React Native 0.88, TypeScript, Expo Router)**. It talks to the same Node API as the website (`Fraud_Aware/backend`).

## Design: "Raise the flag"

The look comes from the brand sheet (`Fraud_Aware/brand/brand.md`), not from any other app:

- Soft and bright, light only: white rounded cards on a sky ground, navy words, coral as the one bright colour. No dark backgrounds (brand rule).
- Fonts: **Baloo 2** for headlines, **Hind** for reading text (both support Hindi).
- Floating pill navigation with labels, and a raised coral flag button in the middle to share a story.
- Story cards (category pill, headline, excerpt, evidence pictures inside the card) with labelled actions: Helpful, Me too, Reply.
- Rounded-square avatars, bento-style tiles, segmented controls, step-by-step forms.

## Screens

| Tab | What it does |
| --- | --- |
| **Stories** | Greeting, latest moderator warning, **Scam radar** tiles for trending scam types, then story cards sorted by Latest or Most helpful. Boosted stories are mixed in at slots 2, 6 and 10 like the web. |
| **Check** | "Is this a scam?": paste a number, UPI ID, email or link and see community reports. Most reported this month, and a bento grid of the 19 scam types. |
| **Flag (centre)** | Share a story in three steps: what happened (or record a voice story), add proof (screenshots/videos), flag the scammer (number, UPI ID, link, money lost). Warns while typing if it sees card / Aadhaar / PAN / OTP. |
| **Warnings** | Moderator warnings with a severity strip, plus a one-tap call to the 1930 helpline. |
| **Me** | Profile card, impact tiles (helpful, me too, scammers flagged, scams spotted), stories and reposts, saved, settings, log out. |

Also: **scam lessons** per scam type (step-by-step cards with red flags, channels, reported numbers, what to do), story details, replies sheet, other members' pages, a scam-check page per number/UPI ID, sign in and sign up.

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
