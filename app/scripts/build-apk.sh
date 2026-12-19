#!/usr/bin/env bash
# Builds a release APK:  ./scripts/build-apk.sh  ->  dist/Awaaz-v<version>.apk
# Needs JDK 17, ANDROID_HOME, and (for the real release key) signing props in
# ~/.gradle/gradle.properties: AWAAZ_STORE_FILE / AWAAZ_STORE_PASSWORD / AWAAZ_KEY_ALIAS / AWAAZ_KEY_PASSWORD.
# Without them the APK is signed with the debug key (installs, but cannot update a release-signed install).
set -euo pipefail
cd "$(dirname "$0")/.."
npx expo prebuild --platform android --clean --no-install
cd android
./gradlew assembleRelease -x lint --no-daemon --console=plain
mkdir -p ../dist
VER=$(cd .. && node -p "require('./app.json').expo.version")
cp app/build/outputs/apk/release/app-release.apk "../dist/Awaaz-v$VER.apk"
echo "APK: $(cd .. && pwd)/dist/Awaaz-v$VER.apk"
