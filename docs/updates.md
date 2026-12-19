# Updates: OTA (EAS Update) + new APKs

Awaaz gets updates two ways:

| Change | How it reaches the phone |
|---|---|
| JS / UI / text only (screens, copy, logic) | **OTA** with EAS Update: `eas update --channel production`. The app downloads it by itself on next launch, or from **Settings → Check for updates**. |
| Native (new library with native code, permissions, Android service, SDK upgrade, version bump) | **New APK** on [GitHub Releases](https://github.com/Aqeel201/awaaz/releases). Settings has a "Naya APK (GitHub Releases)" link. |

## Configuration
- `app/app.json`
  - `runtimeVersion: { "policy": "appVersion" }` → the runtime is the app version (`0.1.2`). An OTA published from `0.1.2` code only goes to `0.1.2` APKs, so a JS update can never land on an APK with different native code. **Bump `version` whenever native code changes.**
  - `updates.url`: `https://u.expo.dev/a58c875d-8f88-440c-b410-09b41a78fee1` (EAS project `@skarduride-team/awaaz`).
  - Check on launch: `ALWAYS` (default), launch wait 0 ms (`fallbackToCacheTimeout: 0`): the app opens with what it has and applies a downloaded update on the next start.
- `app/eas.json`: build profile `production` → `"channel": "production"`; `preview` → `"channel": "preview"`.

## In the app (Settings → APP)
`app/src/updates/updates.ts` → `checkAndApplyUpdate()`:
1. `Updates.checkForUpdateAsync()` → "Update dhoond raha hai…"
2. nothing new → "App up to date hai ✓"
3. new → `Updates.fetchUpdateAsync()` → "Naya update mil gaya! Download ho raha hai…" → `Updates.reloadAsync()`
4. failure → "Update check nahi ho saka…"; dev builds (updates disabled) say so.

Settings also shows **version + versionCode** (expo-application), **runtime version**, **channel** and **update id** (`Updates.updateId`, "(APK ke andar)" when running the embedded bundle).

## Publishing an OTA
```bash
cd app
export EXPO_TOKEN=<token>          # vault: "Expo access token (aqee)"
export NODE_USE_ENV_PROXY=1        # Hark sandbox only
npx eas-cli update --channel production --message "Short description" --non-interactive
```
The command prints the update group id and Android update id. Check it with
`npx eas-cli update:list --branch production --limit 5`.

## Publishing a new APK
See [EAS_BUILD.md](EAS_BUILD.md). Bump `version` + `android.versionCode` in `app.json` (and `package.json`),
build with `eas build -p android --profile production`, verify the signature, attach the APK to a GitHub
(pre-)release with notes in English + Roman Urdu.

## History
| Date | What | Id |
|---|---|---|
| 2026-12-20 | APK 0.1.2 (versionCode 3), runtime 0.1.2 | release `day2-fix-2026-12-20` |
