// Expo config plugin: signs release builds with the Awaaz release keystore whose location and
// passwords come from Gradle properties (e.g. ~/.gradle/gradle.properties), never from the repo.
//   AWAAZ_STORE_FILE, AWAAZ_STORE_PASSWORD, AWAAZ_KEY_ALIAS, AWAAZ_KEY_PASSWORD
// Without them, release builds fall back to the debug keystore (installable, but it will NOT
// update over an APK signed with the release key). See docs/SIGNING.md.
const { withAppBuildGradle } = require('expo/config-plugins');

const SIGNING = `
        release {
            if (project.hasProperty('AWAAZ_STORE_FILE')) {
                storeFile file(AWAAZ_STORE_FILE)
                storePassword AWAAZ_STORE_PASSWORD
                keyAlias AWAAZ_KEY_ALIAS
                keyPassword AWAAZ_KEY_PASSWORD
            }
        }`;

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, cfg => {
    let g = cfg.modResults.contents;
    if (!g.includes('AWAAZ_STORE_FILE')) {
      g = g.replace(/signingConfigs \{/, `signingConfigs {${SIGNING}`);
      g = g.replace(
        /(release \{[^}]*?)signingConfig signingConfigs\.debug/,
        "$1signingConfig project.hasProperty('AWAAZ_STORE_FILE') ? signingConfigs.release : signingConfigs.debug",
      );
    }
    cfg.modResults.contents = g;
    return cfg;
  });
};
