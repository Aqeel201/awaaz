# Awaaz

**Roman Urdu / Urdu / Hindi voice assistant for Android.** Say *"Hey Awaaz"* (or tap the orb) and speak naturally:
call someone, send a WhatsApp or SMS, set an alarm or reminder, open an app, search Google/YouTube, turn on the torch.
Every outbound action (call, SMS, WhatsApp) shows a confirm sheet first, and your voice is never stored on a server.

Built with Expo (SDK 58, prebuild) + React Native + TypeScript. Android only.

| Splash | Home | Listening | Confirm |
|---|---|---|---|
| ![](design/png/01-splash-light@2x.png) | ![](design/png/08-home-idle-light@2x.png) | ![](design/png/09-listening-dark@2x.png) | ![](design/png/11-action-confirm-light@2x.png) |

_Design mock-ups for now; real app screenshots will replace them as screens are built._

## Features
**v0.1.0 (in progress)**
- [x] Design system in code: light/dark/system theme, 4 assistant modes (Madadgar · Dost · Sukoon · Josh), Plus Jakarta Sans
- [x] Animated Awaaz Orb (Skia + Reanimated): idle, listening, thinking, done, offline × 4 mode palettes
- [x] Basic components: Button, Chip, ModeSwitch, TabBar (Chat · Awaaz · Routines)
- [ ] All screens from the design (onboarding, home, voice flow, chat, routines, settings)
- [ ] Speech-to-text + text-to-speech (Urdu, Roman Urdu, Hindi, English)
- [ ] Offline command parser + LLM intent (free tier) via a small proxy
- [ ] Actions: call, SMS, WhatsApp, alarm/reminder, open app, search, torch, volume, Wi-Fi/Bluetooth settings
- [ ] Confirm sheet + Roman Urdu permission explanations

**Later:** "Hey Awaaz" wake word, lock-screen bubble, routines, contact nicknames, OTA updates.

## Project layout
```
app/                 Expo app
  app/               screens (expo-router): (tabs)/chat · index (Awaaz) · routines, dev (orb storybook)
  src/theme/         tokens.ts, ThemeProvider, fonts
  src/components/    Orb/, Button, Chip, ModeSwitch, TabBar, Text, Icon
  test/              Jest + React Native Testing Library
  plugins/           Expo config plugins (release signing, build tweaks)
  scripts/           build-apk.sh
design/              Figma exports (PNG/SVG per screen, design system, icon)
docs/                notes per feature (DESIGN_SYSTEM.md, SIGNING.md, ...)
release-notes/       vX.Y.Z.md per release (used by the APK workflow)
```

## Run it
Needs Node 22, JDK 17 and the Android SDK (or a phone with USB debugging).
```bash
cd app
npm ci
npx expo run:android        # dev build on a connected phone/emulator
```
The orb storybook is at the **Dev: orb states →** link on Home (route `/dev`).

## Test
```bash
cd app
npx tsc --noEmit            # typecheck
npx jest                    # unit + component tests
```
CI runs both on every push and pull request (`.github/workflows/ci.yml`).

## Build an APK
```bash
cd app
./scripts/build-apk.sh      # -> app/dist/Awaaz-v<version>.apk
```
Release builds are signed with the Awaaz release key when the signing properties are present (see [docs/SIGNING.md](docs/SIGNING.md)); otherwise with the debug key.

## Releases
1. Feature branch (`feat/YYYY-MM-DD-name`) → PR → CI green → merge to `main`.
2. Bump `version` / `android.versionCode` in `app/app.json`, add `release-notes/vX.Y.Z.md` (English + Roman Urdu), update `CHANGELOG.md`.
3. `git tag vX.Y.Z && git push origin vX.Y.Z` → **Android APK** workflow builds the signed APK and publishes a GitHub Release with it.

Install: download the APK from the latest [Release](../../releases) on your phone and open it. Updates install over the old version.

## Docs
- [Design system](docs/DESIGN_SYSTEM.md)
- [Release signing](docs/SIGNING.md)
- [Daily progress (Roman Urdu)](PROGRESS.md) · [Changelog](CHANGELOG.md)

## License
Code: all rights reserved © Aqeel Ahmed (for now). Font: Plus Jakarta Sans, SIL Open Font License.
