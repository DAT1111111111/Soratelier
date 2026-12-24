# Soratelier for Android · 2.4.0

A pocket painting studio for phones and tablets. The app opens to **My paintings** and works offline. The Windows and Android apps share the same editable project format.

## Install

1. Use a phone or tablet with **Android 9 or newer** and an up-to-date Android System WebView. The APK is signed for direct installation. It is not a Google Play listing.
2. Transfer **Soratelier.apk** to the phone’s Downloads folder. For USB, unlock the phone and choose **File transfer**. [Android USB guide](https://support.google.com/android/answer/9064445?hl=en)
3. Open the phone’s Files app and tap **Soratelier.apk**, then **Install**. If prompted, review the installer and allow that file manager to install the APK only if you trust the copy. You can turn that permission back off after installation. Leave Play Protect enabled. Device or organization policies may restrict installation. [Android installation guide](https://developer.android.com/distribute/marketing-tools/alternative-distribution)
4. Tap **Open** or launch Soratelier from the app drawer. You can delete the installer from Downloads after installation.

## First painting

Choose **Portrait**, **Square**, **Landscape**, or **New** for custom dimensions. To explore the tools, tap **Air Mail** for comic frames and editable lettering, **Cape Solace** for layers, or **Midnight Bloom** for symmetry and replay. Each study opens as a new editable painting.

| Action | How |
| --- | --- |
| Draw | Drag a finger or a supported pressure-sensitive pen. Tap the active **Brush** to change presets or create a custom brush. |
| Undo and redo | Tap with two fingers to undo or three to redo. The top arrows do the same. |
| Move the canvas | Pinch to zoom and drag with two fingers to pan. Tap the zoom percentage to fit. Tap the four corners to hide or restore controls. |
| Pick a color | Hold one finger still on the painting while using a paint tool. Tap **Color** to choose a new color. |
| Draw only with a pen | In the gallery, tap the sliders at the top and turn off **Draw with a finger**. One finger will pan. Pressure depends on the device and pen. |
| Make selections or effects | **Tools** includes lasso, wand, smudge, blur, liquify, transform and filters. Swipe across tool options if needed. |
| Work with layers | Tap **Layers** for folders, masks, blending, and reordering. The row menu contains layer actions. |
| Add lettering or line art | **Create** offers vector layers, editable text, speech balloons, comic layouts and perspective rulers. |
| Replay | **Create → Timelapse** opens playback, recording options, saved frames and WebM video export. |

Turn the device for a landscape dock. Larger tablets can display the color and layer controls beside the canvas. Android Back closes the current panel or returns to the gallery.

## Keep and transfer your work

The gallery autosaves inside the app. Wait for **In gallery** before closing. **Uninstalling or clearing app storage removes the private gallery and custom brushes.** Save important work before doing either.

- Use **Export → Save editable project (.sora)** to keep an independent file in Android Files. The disk button does the same on wider screens. You can also save a copy from a gallery card’s menu.
- Copy a saved `.sora` file to your PC and open it in Soratelier 2.4. To bring a painting back, copy its `.sora` file to your phone and tap **Open**. Changes are local. Save a new file to transfer the latest edits.
- Export your custom brushes from the brush editor as `.sorabrush` files. Device fonts can differ, so save a PNG as a visual reference when moving lettering between devices.
- Choose **Share PNG** for a flattened picture. Saved projects can include hidden layers and earlier or undone work in their timelapse. Pause and clear the recording before sharing a project if its history is private.
- PSD and OpenRaster can carry multiple layers. Text, paths and comic panels are rendered as pixels in those formats. Keep the `.sora` master for editable objects and replay.

## Limits and troubleshooting

- Very large or highly layered canvases can exceed a phone’s available memory. The quick presets are a good starting size. The mobile file picker accepts up to 256 MiB per project or image and 36 MiB per brush import. Exports are limited to 512 MiB. Format checks and device memory can impose smaller practical limits.
- If the gallery cannot save, use **Save copy** to write a separate `.sora` file before leaving the painting. Make room for the app and retry.
- If the studio stays on the opening screen, update Android System WebView and Chrome, then reopen Soratelier. Keep backups in Files before changing any app storage.
- Install updates over the existing app using the same signing identity. Keep the original APK and your project backups.

This build uses Android’s system document picker. It requests no Android permissions, including Internet access. [About the system file picker](https://developer.android.com/training/data-storage/shared/documents-files)
