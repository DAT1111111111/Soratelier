# Building and testing Soratelier

Start in the repository root. The web build uses Python 3.10+ and the standard library. Preparing all three editors also needs Node.js 22+.

## Where to edit

| Directory | Purpose |
| --- | --- |
| [studio](studio) | Shared painting engine, layered project format, tools, studies and browser UI |
| [android/studio](android/studio) | Android-specific replacements and touch interface |
| [android](android) | Native WebView activity, document picker, sharing, SDK build and resources |
| [windows](windows) | Electron host, preload bridge, native share helper and portable launcher |
| [tests](tests) | Browser, Android interface and Windows integration checks |
| `out/` | Local build products, dependencies and scratch files. Changes here can be overwritten. |

The Android build starts with the shared modules. A matching filename in `android/studio` overrides the shared file. If you add a shared tool, include it in the [browser](studio/build.py) and [Android](android/studio/build.py) build lists. The Windows editor uses the browser build with its own desktop bridge.

## Web and build checks

```sh
python build.py Soratelier.html
python prepare.py
node test.cjs
```

Open `Soratelier.html` locally in Chrome or Edge. The second command stages the editors and tests in `out/`. It does not need a Windows or Android SDK. The last command checks the version, scripts, embedded assets and desktop integration. Run the preparation step again after editing the source.

## Windows x64

Use a Windows 10 or 11 SDK with `Windows.winmd` and the 64-bit .NET Framework C# compiler. If the SDK is installed elsewhere, set `SORA_WINMD` to the full path of the metadata file. The first build downloads Electron and the packaging tools. Run the following commands after preparation.

```powershell
cd out/windows
npm ci
npm start
```

Close the editor, then run `npm run portable` in the same directory. The resulting app is `out/windows/dist/Soratelier.exe`. Local builds are unsigned. The launcher verifies its bundled runtime and extracts it under the current user's local app data.

## Android

Use JDK 17, Android SDK Platform 36 and Build Tools 36.0.0. Set `JAVA_HOME` and `ANDROID_HOME` to the JDK and SDK directories. For an alternate SDK layout, set `ANDROID_JAR` and `ANDROID_BUILD_TOOLS` explicitly. The app targets Android 9 or newer with a current WebView.

On Windows, run the following from the repository root after preparation.

```powershell
.\out\android\build-local.ps1
```

The helper creates or reuses your local signing identity in `%LOCALAPPDATA%\Soratelier\AndroidSigning`. Windows protects the password for your account. Back up your signing material privately. The public repository does not contain release keys.

For a separately managed signing identity, set `SORA_KEYSTORE`, `SORA_ALIAS` and `SORA_STORE_PASSWORD` in your environment. If the key password differs, set `SORA_KEY_PASSWORD` too. Use a private shell or a local secret manager. Run the following command from the repository root.

```sh
python out/android/build.py
```

The build verifies the APK signature, alignment and embedded page. Find the result at `out/android/build/Soratelier.apk`. A different signing key cannot update an installation signed with the release key. Use a test device or emulator for your own builds. Keep project backups.

## Integration tests

Run `python prepare.py` first. The following checks use Chrome and Playwright Core. Set `CHROME` to the browser executable if it is outside the default Windows installation. Tests write their output under `out/`.

```sh
npm install --prefix out --no-save --ignore-scripts playwright-core@1.55.0
node out/tests/appearance.cjs
node out/tests/finishing.cjs
node out/tests/transfer26.cjs
node out/android/qa/finish26.cjs
node out/tests/geometry.cjs
node out/tests/brush-lab.cjs
node out/tests/psd-roundtrip.cjs
node out/android/qa/gallery.cjs
node out/android/qa/motion.cjs
```

The appearance check covers both page builds, live system changes, manual overrides, accent contrast, narrow screens, fallback storage and unchanged pixel data. Edit `studio/appearance.js` and `studio/appearance.css` for shared appearance settings. The head script applies them before the first style sheet. Keep these settings outside project serialization.

The transfer check saves and reopens a layered study in both interfaces. It covers an editable glow, kit merging, undo, crop, animation and project conversion. The Android interface tests use mobile browser viewports. For native file handling, install the APK on a test device and check opening, saving, sharing, and recovery after an app restart.

On Windows, run `npm ci` in `out/windows` and install Playwright Core as above. These checks launch Electron with an isolated gallery and temporary file dialogs.

```powershell
node out/win-qa/appearance.cjs
node out/win-qa/finish26.cjs
node out/win-qa/restart.cjs
```

To test the packaged editor after `npm run portable`, set `$env:SORATELIER_PACKED_TEST = "1"` for these commands.

Run the Windows appearance test after a portable build with `SORATELIER_PACKED_TEST=1` to target the packaged application. It checks native and page theme changes, settings after a restart, and writes previews to `out/test-output/`. On Android, check **System** by changing the device night setting with a painting open, then select a fixed theme and relaunch.

## Contributing

Describe the user-visible behavior, platforms affected and tests you ran. Include a small synthetic drawing for import or rendering bugs. Keep private artwork, credentials, keystores, generated executables and test profiles out of commits. For a file format change, test both an older document and a new round trip between platforms.
