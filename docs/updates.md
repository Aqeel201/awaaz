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
The command prints the update group id and Android update id.

**On an arm64 Linux machine (the Hark sandbox):** `node_modules/hermes-compiler` ships no linux-arm64 `hermesc`, so the
normal export fails at the Hermes bytecode step. Export plain JS first and publish that (Hermes runs JS source too):
```bash
CI=1 npx expo export --platform android --output-dir dist --no-bytecode
npx eas-cli update --channel production --environment production --platform android \
  --skip-bundler --input-dir dist --message "..." --non-interactive
rm -rf dist
```
On x86_64 (GitHub Actions, most laptops) the plain `eas update` command works with bytecode. Check it with
`npx eas-cli update:list --branch production --limit 5`.

## Publishing a new APK
See [EAS_BUILD.md](EAS_BUILD.md). Bump `version` + `android.versionCode` in `app.json` (and `package.json`),
build with `eas build -p android --profile production`, verify the signature, attach the APK to a GitHub
(pre-)release with notes in English + Roman Urdu.

## History
| Date | What | Id |
|---|---|---|
| 2026-12-20 | APK 0.1.2 (versionCode 3), runtime 0.1.2, EAS build `ea5ac819` | [release `day2-fix-2026-12-20`](https://github.com/Aqeel201/awaaz/releases/tag/day2-fix-2026-12-20) |
| 2026-12-20 | Test OTA #1 (Settings about text gets "(OTA update #1 ✓)"), channel `production`, runtime 0.1.2, commit `cf498f1` | update `01a29032-07e1-78b5-a355-708512947ace` (group `4abd8302-6ab5-431f-a248-e4de62c0e9b7`) |
| 2026-12-20 | OTA #2: TTS fallback chain for voice samples (about text "(OTA update #2 ✓)"), channel `production`, runtime 0.1.2, commit `5735412` (PR #7) | update `01a291ba-cbf6-7d40-9925-c3069373bff0` (group `f4948f86-4837-41d2-b3e5-2d6dfafd8c7f`) |
