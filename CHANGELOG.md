# Changelog

All notable changes to Awaaz. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions follow [SemVer](https://semver.org/).

## [Unreleased]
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
