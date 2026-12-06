/**
 * Signs the release APK with the LibreWake release key (008).
 *
 * The key never enters the repository. Gradle reads a properties file with storeFile,
 * storePassword, keyAlias and keyPassword from $LIBREWAKE_SIGNING, or by default from
 * ~/.config/librewake/signing.properties. Without that file the release build falls back to
 * the debug key, so every contributor can still build; such an APK is not a release.
 */
const { withAppBuildGradle } = require('expo/config-plugins');

const LOAD = `
// LibreWake release signing (plugins/withReleaseSigning.js); the key stays outside the repo.
def lwSigningFile = file(System.getenv("LIBREWAKE_SIGNING") ?: "\${System.getProperty('user.home')}/.config/librewake/signing.properties")
def lwSigning = new Properties()
if (lwSigningFile.exists()) {
    lwSigningFile.withInputStream { lwSigning.load(it) }
} else {
    logger.warn("LibreWake: no release key at \${lwSigningFile}; the release APK uses the debug key.")
}
`;

const RELEASE_CONFIG = `
        release {
            if (lwSigningFile.exists()) {
                storeFile file(lwSigning['storeFile'])
                storePassword lwSigning['storePassword']
                keyAlias lwSigning['keyAlias']
                keyPassword lwSigning['keyPassword']
            }
        }`;

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    let gradle = cfg.modResults.contents;
    if (gradle.includes('lwSigningFile')) return cfg;
    gradle = gradle.replace(/\nandroid \{/, `${LOAD}\nandroid {`);
    gradle = gradle.replace(/signingConfigs \{\n/, `signingConfigs {${RELEASE_CONFIG}\n`);
    // The release buildType: the second "signingConfig signingConfigs.debug".
    const marker = 'signingConfig signingConfigs.debug';
    const first = gradle.indexOf(marker);
    const second = gradle.indexOf(marker, first + marker.length);
    if (second < 0) throw new Error('withReleaseSigning: release signingConfig not found');
    gradle =
      gradle.slice(0, second) +
      'signingConfig lwSigningFile.exists() ? signingConfigs.release : signingConfigs.debug' +
      gradle.slice(second + marker.length);
    cfg.modResults.contents = gradle;
    return cfg;
  });
};
