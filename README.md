# Soratelier

Draw offline in a browser, on Windows or on Android. Soratelier combines pressure-sensitive raster brushes with editable vector paths, lettering and comic panels. Save layered work as `.sora`, exchange PSDs or export a flattened image.

![Soratelier drawing workspace](Soratelier-Preview.png)

## Try it

Download the source ZIP and extract it. Run the following command in the extracted folder with Python 3.10 or newer.

```sh
python build.py Soratelier.html
```

Open **Soratelier.html** in Chrome or Edge. Choose **File → Open comic study**, press **T** and click the speech bubble to edit it. Save a copy before closing. The source file index.html is a template.

[Drawing guide](GUIDE.md) · [Android guide](Soratelier-Android.md)

## Build all three interfaces

With Python 3.10+ and Node.js 22+ installed, run these commands from the repository root.

```sh
python prepare.py
node test.cjs
```

The first command creates the standalone HTML and stages both native projects under **out/**. Edit the root sources and rerun it to refresh generated files. Mobile-specific files prefixed with **mobile-** replace their desktop counterparts for Android. The remaining native file locations are listed in [targets.json](targets.json).

- **Windows** — In `out/windows`, run `npm ci` and then `npm start`. Run `npm run portable` on Windows x64 to package the application. The first build needs network access for Electron and its packaging tools.
- **Android** — Use JDK 17, Android SDK Platform 36 and Build Tools 36.0.0. Set JAVA_HOME and ANDROID_HOME. On Windows run `.\out\android\build-local.ps1` in PowerShell. The script generates or reuses a local signing identity under LocalAppData. Keep the identity private and back it up securely. Other platforms can run `python out/android/build.py` with SORA_KEYSTORE, SORA_ALIAS and SORA_STORE_PASSWORD set in the environment. Use Android 9 or newer with an up-to-date WebView.

## Compatibility

Use the native project format for editable work. PSD conversion may change unsupported effects or text. The experimental IPV reader accepts a limited subset of uncompressed files. Work on copies and keep the originals. Soratelier is an independent project with no affiliation with ibisPaint.

## Contributing

Include the platform, steps to reproduce, expected result and actual result in bug reports. Use synthetic drawings to demonstrate import issues. For changes, rerun the checks above and describe what you tested. Keep signing keys, private artwork and generated files out of pull requests.

## License

Original project code is available under the [MIT License](LICENSE). See [third-party notices](THIRD-PARTY-NOTICES.txt) for the bundled PSD codec and its dependencies and [Electron license](LICENSE.electron.txt) for the desktop runtime.
