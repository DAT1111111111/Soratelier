# Soratelier

An offline drawing and animation studio for Windows, Android, and the browser. Paint with pressure-sensitive brushes, edit text and vector paths, and keep the same layered project when you switch devices.

**[Download 2.7.0](https://github.com/DAT1111111111/Soratelier/releases/tag/v2.7.0)** · [Drawing guide](GUIDE.md) · [Android guide](Soratelier-Android.md) · [Build and test](CONTRIBUTING.md) · [MIT license](LICENSE)

![Soratelier in dark mode with Cape Solace, a color picker and editable layers](Soratelier-Preview.png)

## Choose your workspace in 2.7

Start with **System** to follow the device, or pick **Light** or **Dark**. Click the moon or sun in the editor or gallery to switch instantly. On Windows and in the browser, **Ctrl+Shift+L** does the same.

Open **Canvas → Appearance** on desktop or **Menu → File → Appearance** on Android. Choose one of six accent colors and a dotted, plain or neutral gray surround. Your choices stay on this device. Switching themes leaves artwork, color values and exports unchanged.

[See the Appearance controls on Windows](docs/appearance.png) · [See the Android workspace](docs/android.png)

## Start drawing

Choose a download below or [build Soratelier 2.7.0 from source](CONTRIBUTING.md).

| Platform | Download | First step |
| --- | --- | --- |
| Windows x64 | [Soratelier.exe](https://github.com/DAT1111111111/Soratelier/releases/download/v2.7.0/Soratelier.exe) | Run the portable app. [Check its self-signed signature and file hash](#verify-the-windows-download). |
| Android 9 or newer | [Soratelier.apk](https://github.com/DAT1111111111/Soratelier/releases/download/v2.7.0/Soratelier.apk) | Install the signed APK. To keep your gallery, back up important projects, then install over the previous release and choose **Update**. |
| Browser | [Soratelier.html](https://github.com/DAT1111111111/Soratelier/releases/download/v2.7.0/Soratelier.html) | Save the file and open it locally in Chrome or Edge. |
| Any platform | [Editable examples](https://github.com/DAT1111111111/Soratelier/releases/download/v2.7.0/Soratelier-Examples.zip) | Extract the ZIP and open a `.sora` project from **My paintings**. |

Use [SHA256SUMS.txt](https://github.com/DAT1111111111/Soratelier/releases/download/v2.7.0/SHA256SUMS.txt) to check the downloads. The app works offline and keeps its gallery on your device. Save important work as `.sora` files before clearing app or browser storage.

### Verify the Windows download

The current **2.7.0** portable EXE has a SHA-256 Authenticode signature from Soratelier and an RFC 3161 timestamp from DigiCert. Soratelier uses a **self-signed certificate**. Windows may report an unknown publisher, an untrusted certificate chain or a SmartScreen warning. The timestamp verifies the signing time only.

In PowerShell, run `Get-FileHash .\Soratelier.exe -Algorithm SHA256` in your download folder and compare the full result with the first value below. The [public certificate](https://github.com/DAT1111111111/Soratelier/releases/download/v2.7.0/Soratelier-CodeSigning.cer) is provided for inspection only. Leave your Windows trust settings unchanged.

| Windows release file | SHA-256 |
| --- | --- |
| `Soratelier.exe` | `82d698de18db50100993d1726f1fd1d6e466db9347f3feff5d677e144c65cdda` |
| `Soratelier-CodeSigning.cer` | `47cba928b31a93fb9c914d7499f443540c72b04be5b46819fe43e05b3a7d6bed` |

The signed download replaced the original unsigned 2.7.0 file at the same URL. Its bundled program is unchanged.

## Try the finishing tools

1. Open **My paintings → Lantern Ferry** to work on a fresh copy of the ten-layer night scene.
2. Select **08 · Amber light** and open **Create → Layer effects**. Change the glow from amber to blue. Press **Before** to compare, then **Apply** to keep the effect editable.
3. Choose **File → Studio kit → Lantern Ferry kit → Add to library**. Paint with **Firefly trail** or **River glints**. On Android, open the menu at the top left to find **File**.
4. Use **Canvas → Crop & extend** to change the composition without stretching the drawing.

<details>
<summary>Preview the layer editor and Android workspace</summary>

![A glow adjustment with the original layered artwork visible in the preview](docs/glow.png)

<img src="docs/android.png" width="320" alt="Soratelier on Android with the canvas, brush controls and layer count">

</details>

## What you can make

| Task | Tools |
| --- | --- |
| Paint and blend | Custom brushes, stabilization, smudge, blur, symmetry, reference images and perspective guides |
| Work in layers | Folders, masks, clipping, blend modes, editable curves, gradient maps, halftones, outline, glow and shadow |
| Color line art | Gap-closing fill, edge expansion, multi-stop gradients, saved palettes and an eyedropper |
| Edit a drawing | Lasso, magic wand, free transform, liquify, crop and filters |
| Letter a comic | Editable text, vector paths, speech balloons and panel dividers |
| Animate | Frame timing, onion skinning, GIF, WebM, sprite sheets and timelapse replay |

Use **.sora** on 2.6 or newer for editable effects and animation. Transfer brushes, palettes, gradients and favorites with **.sorakit**. PSD and OpenRaster exports render Soratelier layer effects into pixels. Some third-party features may change during conversion. The experimental IPV reader handles a limited subset of uncompressed files. Work on copies.

## Build from source

With Python 3.10 or newer, build a self-contained browser app from the repository root.

```sh
python build.py Soratelier.html
```

To prepare the Windows and Android projects as well, install Node.js 22 or newer and run the following commands.

```sh
python prepare.py
node test.cjs
```

The [developer guide](CONTRIBUTING.md) covers native packaging, Android signing, the source layout and tests. You can [report a bug](https://github.com/DAT1111111111/Soratelier/issues) with your platform, version and a small example that reproduces it.

## License

Soratelier's original code is available under the [MIT License](LICENSE). The bundled PSD codec, its dependencies and Electron retain their respective licenses. See [third-party notices](THIRD-PARTY-NOTICES.txt), [Apache 2.0](LICENSE.apache-2.0.txt) and [Electron](LICENSE.electron.txt).

Soratelier is an independent project with no affiliation with ibisPaint.
