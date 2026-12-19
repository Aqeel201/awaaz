# Android APK with Expo EAS Build

Signed APKs can be built on **Expo EAS Build** (free plan, free queue). This was set up while GitHub Actions
was locked for billing; the tag-based GitHub workflow (`android-apk.yml`) still exists as the other route.

| | |
|---|---|
| EAS project | [`@skarduride-team/awaaz`](https://expo.dev/accounts/skarduride-team/projects/awaaz) |
| Project ID | `a58c875d-8f88-440c-b410-09b41a78fee1` |
| Owner | Expo organization `skarduride-team` (`owner` in `app/app.json`) |
| Config | `app/eas.json` |
| Output | APK (`android.buildType: "apk"`) for both `preview` and `production` |
| First build | [9f79d365](https://expo.dev/accounts/skarduride-team/projects/awaaz/builds/9f79d365-8e3e-4aed-9913-28ca5a118bc9) — 0.1.0 (versionCode 1), signature verified |
| Signing | Awaaz release key (alias `awaaz`), SHA-256 `A0:D4:32:1F:…:87:1B` (see [SIGNING.md](SIGNING.md)) |

## Profiles (`app/eas.json`)
- `preview` — internal APK, update channel `preview`.
- `production` — internal APK, update channel `production`.

Both use `credentialsSource: "local"`: EAS reads `app/credentials.json` on the machine that starts
the build and sends the keystore to the build server for that build only. Nothing is stored in the repo.

## Local credentials (never commit)
`app/credentials.json` and `app/credentials/` are git-ignored. Create them from the backup keystore:

```json
{
  "android": {
    "keystore": {
      "keystorePath": "credentials/android/awaaz-release.jks",
      "keystorePassword": "<keystore password>",
      "keyAlias": "awaaz",
      "keyPassword": "<key password>"
    }
  }
}
```

## Build
```bash
npm i -g eas-cli
cd app
export EXPO_TOKEN=<Expo access token>        # or: eas login
eas build -p android --profile production --non-interactive --no-wait
eas build:list --platform android --limit 5  # status + APK link
```

The free queue usually takes 30–90 minutes. When it finishes, the build page has an **Install / Download** button
with the `.apk` artifact.

Check the signature after downloading:
```bash
apksigner verify --print-certs awaaz.apk | grep SHA-256
```
The APK is signed with the **v2 scheme only** (minSdk 24+, no v1/JAR signature), so
`keytool -printcert -jarfile` prints nothing; use `apksigner` (Android build-tools) or Google's `apksig` library.
It must print `A0:D4:32:1F:08:BF:48:AD:B9:A9:1C:15:80:B0:DA:64:5D:9C:15:2C:F1:80:B9:78:45:6D:FD:85:38:A9:87:1B`.

## Over-the-air updates (expo-updates)
`expo-updates` is installed. `runtimeVersion` uses the `appVersion` policy (so `0.1.0` builds only take
`0.1.0` updates) and `updates.url` points at `https://u.expo.dev/a58c875d-8f88-440c-b410-09b41a78fee1`.
JS-only fixes can later be shipped with:
```bash
eas update --channel production --message "..."
```
A native change (new native module, permissions, SDK upgrade) still needs a new APK and a version bump.

## Notes
- The free EAS worker (4 vCPU / 15 GB) ran out of memory compiling Skia's C++ at full parallelism.
  `eas.json` sets `GRADLE_OPTS` (Xmx3g, no parallel, 2 workers) and `plugins/withAndroidBuildTweaks.js`
  adds `org.gradle.workers.max=2` / `org.gradle.parallel=false` only when `EAS_BUILD=true`. A build takes ~25 min.
- `package-lock.json` must be in sync for `npm ci` on the builder (npm 10.9); after adding packages, run `npm install` and commit the lock.
- The `withReleaseSigning` plugin only applies when `AWAAZ_STORE_FILE` is set (local / GitHub builds);
  on EAS the keystore from `credentials.json` is injected by EAS itself.
- GitHub releases / tags are not created by EAS. `v0.1.0` is tagged later, after all MVP screens.
