# Releasing

## The release key

- The key lives outside the repository: `~/.config/librewake/librewake-release.jks`, with
  `~/.config/librewake/signing.properties` (storeFile, storePassword, keyAlias,
  keyPassword). Both files are mode 600.
- Point `LIBREWAKE_SIGNING` at another properties file to use a different location.
- `plugins/withReleaseSigning.js` wires it into the generated Gradle file.
- Without the key, release builds fall back to the debug key and print a warning. Such
  an APK is not a release.
- **Back up both files and the password.** If the key is lost, updates can no longer be
  installed over existing installs.
- Certificate SHA-256:
  `F9:71:66:B3:D0:4F:7F:58:09:84:4F:AE:7C:2A:00:3E:A4:E8:BF:11:5B:E4:42:59:AE:E8:B5:ED:B2:2E:56:B1`.

## Steps

1. Bump `version` and `android.versionCode` in `app.json`. Add an entry to `CHANGELOG.md`
   and a file under `docs/release-notes/`.
2. Run the gates:
   ```bash
   npm ci && npx tsc --noEmit && npm run lint && npm test
   npx expo prebuild --platform android --clean --no-install
   (cd android && ./gradlew :alarm-core:testDebugUnitTest assembleRelease)
   ```
3. Check the APK:
   ```bash
   apksigner verify --print-certs android/app/build/outputs/apk/release/app-release.apk
   aapt2 dump permissions android/app/build/outputs/apk/release/app-release.apk | grep INTERNET
   ```
4. Copy the APK to `LibreWake-<version>.apk` and write its `sha256sum` next to it.
5. Close the device-validation checklists, then tag and publish:
   ```bash
   git tag -a v<version> -m "LibreWake <version>" && git push origin v<version>
   gh release create v<version> LibreWake-<version>.apk LibreWake-<version>.apk.sha256 \
     --title "LibreWake <version>" --notes-file docs/release-notes/v<version>.md
   ```
