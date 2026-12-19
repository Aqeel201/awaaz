// Expo config plugin: build tweaks for Linux build hosts (same approach as SkarduRide).
// - Points react { hermesCommand } at the Linux x64 hermesc shipped in node_modules (the %OS-BIN%
//   auto-detection fails on non-x64 Linux with "OS not recognized").
// - Builds native code for armeabi-v7a + arm64-v8a only (32-bit + 64-bit phones), which keeps
//   the APK small and leaves out the x86 emulator libs.
const { withAppBuildGradle, withGradleProperties } = require('expo/config-plugins');

const ABIS = 'armeabi-v7a,arm64-v8a';

module.exports = function withAndroidBuildTweaks(config) {
  config = withAppBuildGradle(config, cfg => {
    let g = cfg.modResults.contents.replace('/hermesc/%OS-BIN%/hermesc', '/hermesc/linux64-bin/hermesc');
    if (!g.includes('abiFilters')) {
      const filters = ABIS.split(',').map(a => `"${a}"`).join(', ');
      g = g.replace(/(defaultConfig \{\n)/, `$1        ndk { abiFilters ${filters} }\n`);
    }
    cfg.modResults.contents = g;
    return cfg;
  });
  config = withGradleProperties(config, cfg => {
    const props = cfg.modResults.filter(p => !(p.type === 'property' && p.key === 'reactNativeArchitectures'));
    props.push({ type: 'property', key: 'reactNativeArchitectures', value: ABIS });
    cfg.modResults = props;
    return cfg;
  });
  return config;
};
