# Changelog

All notable changes to Awaaz. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions follow [SemVer](https://semver.org/).

## [Unreleased]

## [0.1.1] - 2026-12-20 (Day 2 build)
### Added
- First-run onboarding from design screens 01–07, light + dark: splash, 3 swipeable intro pages, permissions, name & voice (Step 1/2), wake-word training UI (Step 2/2). See `docs/ONBOARDING.md`.
- `OnboardingProvider`: saves onboarding done, assistant name, voice and wake-training flag (AsyncStorage); Home redirects to onboarding on first run.
- Real Android runtime permissions (RECORD_AUDIO, READ_CONTACTS, CALL_PHONE, SEND_SMS, POST_NOTIFICATIONS) with Roman Urdu reasons; Accessibility opens system settings; blocked permissions open app settings.
- Design-frame layout helpers (`useDesignFrame`, `textTop`) for 1:1 placement on 390×844 and proportional scaling elsewhere.
- Icons: alarm, shield, lock, back, contacts, accessibility, bell, sparkle, info, refresh. `Orb` gets `halo` prop.
- Tokens: `screenTint` (light from design, dark derived) and `cardShadow`.
- 4 new test files (onboarding model, provider, permissions, screens).
### Changed
- Phone icon now uses the design's path. Version 0.1.1 / versionCode 2.

## [0.1.0-day1] - 2026-12-19
### Added
- Expo SDK 58 app (`com.aqeel.awaaz`, "Awaaz" 0.1.0 / versionCode 1), TypeScript strict, expo-router, Android only.
- App icon + adaptive icon (with monochrome) and light/dark splash from the design.
- Design tokens (`app/src/theme/tokens.ts`): light/dark colours, 4 mode palettes, type scale, spacing, radii.
- `ThemeProvider` with System / Light / Dark and saved assistant mode; Plus Jakarta Sans bundled (500–800).
- Awaaz Orb (Skia + Reanimated) with idle, listening, thinking, done and offline states for all 4 modes.
- Components: Button (primary/secondary/tonal/danger), Chip, ModeSwitch, TabBar (Chat · Awaaz · Routines with centre mic), Text, Icon.
- `/dev` screen showing every orb state, mode palette and component.
- Tests (Jest + React Native Testing Library) for tokens, ThemeProvider, ModeSwitch, Orb and components.
- CI: typecheck + tests on push/PR; tag `v*` builds a signed APK and publishes a GitHub Release.
- Release signing via config plugin; docs for design system and signing.
