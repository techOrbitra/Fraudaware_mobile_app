# FraudAware Mobile

The FraudAware app for **Android** (first) and **iOS**: real scam stories shared by the community so others can spot scams in time. One codebase built with **Expo SDK 58 (React Native 0.88, TypeScript, Expo Router)**. It talks to the same Node API as the website (`Fraud_Aware/backend`).

## Design: "White and black"

- Light theme: pure white everywhere with black text and buttons. Dark theme: pure black everywhere with white text and buttons. No tinted surfaces; thin borders separate things.
- The theme follows the phone. People can fix it to Light or Dark in Profile > Settings > Appearance, and the choice is remembered.
- Colour is only a signal: red for danger, money lost and the 1930 helpline, amber for warnings, green for safe. The logo keeps its own colours.
- Home is for reports: only a search bar, one advisory line and the sort tabs sit above the first one. Scam guides and community figures live in Check.
- Font: **Inter** throughout. Docked tab bar with labels.
- Both palettes are in `src/lib/theme.ts`. Use `useTheme()` for colours and `themed()` for style sheets that need them; never hard-code a colour in a screen.

## Screens

| Tab | What it does |
| --- | --- |
| **Home** | Search shortcut, one-line latest advisory, then reports straight away, sorted by Latest or Most helpful. Boosted stories are mixed in at slots 2, 6 and 10 like the web. |
| **Check** | Search a number, UPI ID, email or link against community reports, with a clear risk verdict. Community figures, most reported this month, "Learn how scams work" guides, and all 19 scam types. |
| **Report (centre)** | Report a scam in three steps: what happened (or record a voice note), evidence (screenshots/videos), scammer details (number, UPI ID, link, amount lost). Warns while typing if it sees card / Aadhaar / PAN / OTP. |
| **Alerts** | Moderator alerts with a severity strip, plus a one-tap call to the 1930 helpline. |
| **Profile** | Profile card, impact figures (marked helpful, faced the same scam, scammer details flagged, scams stopped in time), reports and reposts, saved, settings, log out. |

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
