# Release signing (Android)

Awaaz uses **one** release key for every APK. Android only installs an update over an
existing app when both are signed with the same key, so this key must never change or get lost.

| | |
|---|---|
| Keystore | `awaaz-release.jks` (PKCS12), RSA 2048, valid 10,000 days (until 2054) |
| Alias | `awaaz` |
| Owner (DN) | CN=Aqeel Ahmed, OU=Awaaz, O=Aqeel Ahmed, L=Skardu, ST=Gilgit-Baltistan, C=PK |
| Certificate SHA-256 | `A0:D4:32:1F:08:BF:48:AD:B9:A9:1C:15:80:B0:DA:64:5D:9C:15:2C:F1:80:B9:78:45:6D:FD:85:38:A9:87:1B` |
| Created | 2026-12-19 |

The keystore file and its passwords are **not** in this repo (`*.jks`, `*.keystore`, `*signing-info*.txt` are git-ignored).

## Where the key is kept (backups)
1. **Hark vault** of the owner: secret "Awaaz release keystore" (base64 keystore + alias + passwords).
2. **Google Drive** (aqeedigital account, private, not shared): folder **"Awaaz Signing Key (backup)"** with
   `awaaz-release.jks` and `awaaz-signing-info.txt` (alias + passwords).
3. **GitHub Actions secrets** of this repo (used by CI):
   `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`.

PKCS12 keystores use one password for both the store and the key, so `KEYSTORE_PASSWORD` and `KEY_PASSWORD` are the same value.

## How CI uses it
`.github/workflows/android-apk.yml` decodes `KEYSTORE_BASE64` into a temp file and writes
`AWAAZ_STORE_FILE / AWAAZ_STORE_PASSWORD / AWAAZ_KEY_ALIAS / AWAAZ_KEY_PASSWORD` into `~/.gradle/gradle.properties`.
The config plugin `app/plugins/withReleaseSigning.js` points Gradle's `release` signing config at them.
A **tag build refuses to run without the secrets**, so a release can never ship with the debug key.

## Setting the GitHub secrets (once)
Repo → Settings → Secrets and variables → Actions → New repository secret:
- `KEYSTORE_BASE64` = `base64 -w0 awaaz-release.jks`
- `KEYSTORE_PASSWORD` = keystore password
- `KEY_ALIAS` = `awaaz`
- `KEY_PASSWORD` = same as keystore password

## Local signed build
```bash
cat >> ~/.gradle/gradle.properties <<'P'
AWAAZ_STORE_FILE=/path/to/awaaz-release.jks
AWAAZ_STORE_PASSWORD=...
AWAAZ_KEY_ALIAS=awaaz
AWAAZ_KEY_PASSWORD=...
P
cd app && ./scripts/build-apk.sh
```

Check an APK's signer: `apksigner verify --print-certs Awaaz-v0.1.0.apk` → SHA-256 must match the table above.
