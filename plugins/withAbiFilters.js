// Step 4-B.5d: restrict the release APK to phone ABIs.
//
// The RN Gradle template derives `defaultConfig { ndk { abiFilters ... } }`
// from the `reactNativeArchitectures` Gradle property, so setting that
// property here is the supported way to drop the x86/x86_64 native libraries
// (emulator-only ABIs, ~80 MB of libs) without editing the gitignored
// android/ tree directly.
//
// arm64-v8a only (A 10.2): 32-bit devices and the x86/x86_64 emulator ABIs
// are dropped; the owner's V2607 and modern phones are arm64.

const { withGradleProperties } = require('@expo/config-plugins');

const PROPERTY = 'reactNativeArchitectures';
const ABIS = 'arm64-v8a';

module.exports = function withAbiFilters(config) {
  return withGradleProperties(config, (cfg) => {
    const properties = cfg.modResults;
    const existing = properties.find(
      (item) => item.type === 'property' && item.key === PROPERTY,
    );
    if (existing) {
      existing.value = ABIS;
    } else {
      properties.push({ type: 'property', key: PROPERTY, value: ABIS });
    }
    return cfg;
  });
};
