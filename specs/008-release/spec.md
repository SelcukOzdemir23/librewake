# Feature Specification: v1 Release

**Feature Branch**: `008-release` | **Created**: 2026-12-06 | **Status**: Draft

## Clarifications

### Session 2026-12-06

- Q: How is the APK signed? → A: A release key generated now and kept outside the repo
  (`~/.config/librewake/`). The owner backs it up.
- Q: Which CPUs? → A: arm64-v8a and armeabi-v7a in one APK.
- Q: README? → A: English with a Turkish section; screenshots from the emulator.
- Q: Order? → A: Prepare first (signing, changelog, README, notes). Then the owner's
  device session. Publish the GitHub Release after it.
- Q: (Owner, 2026-12-06, after the emulator walkthrough) Wait for the device session? → A:
  No. Publish v1.0.0 now; the owner reinstalls from scratch on the phone and keeps using
  it. The open device-validation rows stay open and are closed in later releases.

## Requirements

- **FR-001**: The release APK MUST be signed with the release key, contain both ABIs and
  declare no INTERNET permission.
- **FR-002**: `CHANGELOG.md`, `docs/release-notes/v1.0.0.md`, `docs/RELEASING.md` and a
  README with screenshots MUST exist.
- **FR-003**: The LICENSE MUST be LibreWake's MIT license.
- **FR-004**: Publishing: tag `v1.0.0`, GitHub Release with the APK and its SHA-256.
  The owner chose to publish before the full device session; open rows stay listed.

## Success Criteria

- **SC-001**: `apksigner verify` shows the release certificate; `aapt2 dump permissions`
  shows no INTERNET.
- **SC-002**: The release page lets a stranger install and verify LibreWake without
  reading the code.
