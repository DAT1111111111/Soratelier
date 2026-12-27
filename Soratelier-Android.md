# Soratelier for Android · 2.7.0

A pocket painting studio for phones and tablets. The app opens to **My paintings** and works offline. Windows and Android share the .sora format. Use 2.6 or newer on both devices to keep editable effects and animation timing.

## Install or update

**Already using Soratelier?** Save important paintings as .sora files first. Install the new APK over the existing app and choose **Update**. Keep the existing installation in place to retain its gallery and settings.

1. Use a phone or tablet with **Android 9 or newer** and an up-to-date Android System WebView. The APK is signed for direct installation.
2. Transfer **Soratelier.apk** to the phone’s Downloads folder. For USB, unlock the phone and choose **File transfer**. [Android USB guide](https://support.google.com/android/answer/9064445?hl=en)
3. Open the phone’s Files app and tap **Soratelier.apk**, then **Install**. If prompted, review the installer and allow that file manager to install the APK only if you trust the copy. You can turn that permission back off after installation. Leave Play Protect enabled. Device or organization policies may restrict installation. [Android installation guide](https://developer.android.com/distribute/marketing-tools/alternative-distribution)
4. Tap **Open** or launch Soratelier from the app drawer. You can delete the installer from Downloads after installation.

## Set up your workspace

Tap the **moon** or **sun** at the top of **My paintings**, or beside the zoom controls while drawing. This switches to a fixed light or dark theme.

For more control, open **Menu → File → Appearance** in a painting. In the gallery, tap the sliders button to open **Drawing preferences**.

- **System** follows the phone or tablet while you draw. Choose it again after using the quick switch to resume automatic changes.
- **Light** and **Dark** stay fixed, including the system bar icons.
- Tap one of six swatches to change the accent. Choose **Dot grid**, **Plain** or **Gray** for the area outside the painting.

Tap **Done** to return. The app remembers your choices on this device. Your artwork, color palette, saved projects and exports stay the same.

## Finishing tools

Start in **My paintings → Lantern Ferry**. Each visit opens a fresh copy. Select **08 · Amber light**, open **Create → Layer effects**, and try changing the glow color from amber to cool blue. Choose **Before** to compare. **Cancel** leaves the layer as it was.

### Edit a layer’s appearance

Open **Create → Layer effects** or the individual layer’s **…** menu. Select a quick style, or combine the six controls below. A dot marks an enabled effect. Tap the large color chip to open the color picker, or enter a hex color. The smaller chips use your current foreground, background, white and black.

| Effect | Try this |
|---|---|
| Curves | Add points on the graph and drag to change contrast. Choose Red, Green or Blue to edit one channel. |
| Gradient map | Map the darkest pixels to the first stop and highlights to the last. Reduce strength to restore the original colors. |
| Halftone | Change dot pitch and angle. Turn on **Transparent paper** to let the layers below show through. |
| Outline | Give a character or lettering a solid edge. |
| Glow | Try warm light around the windows or a fine glow around fireflies. |
| Shadow | Move the shadow horizontally or vertically, then change softness and opacity. |

**Apply** keeps the original pixels, lettering and vector objects editable. Reopen effects from the layer menu to change them, disable the whole set, or copy and paste the settings to another layer. The master switch keeps the settings while hiding them. Use the reset arrow beside **Quick styles**, then apply, to remove all of them. For a folder, select a child layer. Layer effects apply before the layer mask, clipping and blending. Tap **1×** for a closer view and drag to pan. The preview fits the screen and may approximate fine details. Check the canvas at actual size.

Use **Bake effects into pixels** on a paint layer to make a permanent-looking edit that you can still undo during this session. **Apply mask and effects** bakes both together so the clipped result stays the same. Keep a separate .sora master if you may need to adjust the live effects again.

With a keyboard, use **Ctrl+Shift+F** for Layer effects, **Ctrl+Alt+C** for Crop & extend and **Ctrl+Shift+K** for Studio kit.

### Paint a gradient

Select **Gradient** and open the colored strip. Choose **Linear**, **Radial**, **Mirror** or **Sweep**. Tap the ramp to add a stop, then drag it or change **Position**. The first and last stops stay at the ends. Each of the two to eight stops has its own color and opacity. **Use current paint colors** links the endpoints to the main paint swatches. Give a ramp a name, choose **Save preset**, then **Apply**. Saved ramps are also available in Gradient map. Drag on the canvas to draw.

### Fill line art

Choose **Fill → Smart fill**. On a blank layer below the ink, enable **Sample all visible layers**. Start with **Close gaps** at 2 px and **Expand** at 1 px. The first setting can seal narrow openings. The second spreads paint under the lines. Lower both for fine details. **Connected** works on one region. **All matches** changes separate regions of the same color within the selection. **Erase** removes matching coverage on an unlocked paint layer. A selection limits the result. Reset to return to ordinary fill.

### Crop or add room

Use **Menu → Canvas → Crop & extend**. Drag a corner, edge or the frame interior. Enter exact dimensions, choose an aspect ratio or snap the frame to one of nine anchor positions. **Selection** frames the selection’s bounding rectangle. **Trim visible** uses the current visible artwork, ignoring white paper. **Add border** expands all four edges by the entered amount. Choose white or transparent paper.

The crop affects every layer, mask and animation frame, including hidden ones. Review other frames before committing a tight crop. Pixels outside the new frame are discarded when applied. Undo is available in the current session. For an independent original, save a separate project first. Use **Resize painting** to resample instead.

### Carry a brush library

Open **Menu → File → Studio kit → Lantern Ferry kit** and select **Add to library**. The collection contains six saved brushes, two palettes, three gradients and six favorite markers. Find **Firefly trail**, **Willow sprig**, **Silk lantern**, **River glints**, **Distant swallows** and **River reeds** in the brush library’s **Saved** tab.

From **Studio kit**, select categories and choose **Export kit**. Transfer the resulting `.sorakit` file to the other device. Open **Menu → File → Studio kit → Import kit**, review the counts and choose **Add to library**. Import skips matches and renames conflicts. A saved brush must travel with its favorite marker unless it is already in the destination library. The limits are 32 saved brushes, 32 palettes and 36 gradients. Kits exclude your paintings and recent color history.

### Keep effects editable

Use **.sora** on version **2.6 or newer** on both devices. Earlier releases can ignore the effect settings and drop them when saving. PNG, JPEG, animation frames, PSD and OpenRaster render the visible effects into pixels. SVG exports the original editable shapes without the raster effects. Keep a .sora original for live adjustments and save a PNG for a visual reference, especially if the other device has different fonts.

## First painting

Choose **Portrait**, **Square**, **Landscape**, or **New** for custom dimensions. To explore the tools, tap **Lily Pond** for animation, **Air Mail** for comic frames and editable lettering, **Cape Solace** for layers, or **Midnight Bloom** for symmetry and replay. Each study opens as a new editable painting.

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

## Make a short animation

To see a finished loop, tap **Lily Pond** in **Studio studies**, then tap the purple play button on the timeline. The two koi move through 30 drawings at 12 fps. The water and lilies each have a fixed layer. You can draw on any frame without changing the original study.

1. Tap **New**, set the dimensions, check **Frame animation**, then tap **Create canvas**. For a first animation, try 800 × 600. In an existing painting, tap **Create → Frame animation** to animate the active layer, start a blank frame or use eligible visible layers.
2. Draw the first pose. Tap **+** in the timeline to draw the next one. The overlapping circles switch onion skin on or off. Pink shows the previous drawing and blue shows the next. These guides stay out of exports.
3. Tap a thumbnail to edit that frame. Tap it again or tap the frame counter for **Speed**, **Hold**, **Duplicate**, **Move earlier** and **Move later**. A hold of 2 at 12 fps displays the drawing for 2/12 of a second. Tap **Hide timeline** for more space, then tap the film icon beside zoom to bring it back.
4. To combine paint, lettering or line art in a single frame, group its layers in a top-level folder and use the folder as a frame. Unmarked layers stay fixed. Use the layer menu to turn a fixed layer into a frame, or make a frame fixed again. Frames play in order from the bottom of the layer stack up.
5. Tap play to preview. Choose **Loop**, **Ping-pong** or **Play once** in the animation settings. Use the export menu in the player to choose a file type and save to Files. Save **.sora** as well to keep editable layers and timing.

| Format | What you get |
| --- | --- |
| GIF | Animated image, up to 960 px on the long edge. Each frame has up to 256 colors and transparent or opaque pixels. Timing rounds to hundredths of a second. |
| WebM | One cycle of VP8 video up to 1920 px, with transparent areas rendered white. |
| PNG sheet | A grid in playback order. Cells run left to right, then top to bottom. Each drawing takes one cell regardless of its hold. Check the cell dimensions below the selector. |
| Still PNG | The displayed drawing with fixed layers at full resolution. Pause or scrub to choose it. |

**Open** an animated GIF to edit the frames. Soratelier preserves GIF delays of 20 ms or longer. Very short or missing delays use 100 ms. Changing **Speed** replaces imported delays across the animation. Changing **Hold** affects only that frame. A GIF with repeat instructions imports as a loop. **Import image as layer** uses only the first picture.

**Animation** plays your chosen drawings. **Timelapse** replays the work you did while painting. The two controls and exports are independent.

## References, palettes and brush favorites

- Tap **Create → Reference image** and choose a photo or a snapshot of the canvas. Drag the title to move the window and pull the lower right corner to resize it. Pinch to zoom and drag to pan. Tap a pixel to pick its color. The top buttons fit, mirror, minimize or close the image. Restore a minimized reference with the small image button on the canvas.
- Tap **Color** to switch between the Studio palette, recent colors and your saved palettes. **+** saves the current color. The **…** menu creates or renames a palette, samples up to nine colors from the canvas or a reference, and removes a selected swatch. You can keep up to 32 palettes of 36 colors each.
- In **Brush**, tap the star on a brush to keep it in **Favorites**. Tap the star again to remove it.
- Reference images disappear when you leave the painting. They stay out of your layers, timelapse and exported files. Saved swatches and brush favorites stay on this device.

## Find your work

Open a gallery card’s **…** menu to pin the painting, duplicate it, save a copy or delete it. With three or more projects you can search by name, sort by date, name or file size, or show only animations. Pinned paintings appear first.

## Keep and transfer your work

The gallery autosaves inside the app. Wait for **In gallery** before closing. **Uninstalling or clearing app storage removes the private gallery, saved palettes, favorites and custom brushes.** Save important work before doing either.

- Use **Export → Save editable project (.sora)** to keep an independent file in Android Files. The disk button does the same on wider screens. You can also save a copy from a gallery card’s menu.
- Windows and Android 2.6 or later keep masks, folders, editable objects, layer effects, animation timing and timelapse in .sora files. Choose **Open** in My paintings on the destination device.
- Export your custom brushes from the brush editor as `.sorabrush` files. Device fonts can differ, so save a PNG as a visual reference when moving lettering between devices.
- Choose **Share PNG** for a flattened picture. Saved projects can include hidden layers and earlier or undone work in their timelapse. Pause and clear the recording before sharing a project if its history is private.
- PSD and OpenRaster can carry multiple layers. Text, paths and comic panels are rendered as pixels in those formats. Keep the `.sora` master for editable objects, animation and replay.

## Limits and troubleshooting

- Very large or highly layered canvases can exceed a phone’s available memory. The quick presets are a good starting size. The mobile file picker accepts up to 256 MiB per project or image and 36 MiB per brush import. Exports are limited to 512 MiB. Format checks and device memory can impose smaller practical limits.
- Each animation frame uses a layer or folder. Projects can have up to 100 layers, with a 100 megapixel total for paint surfaces and masks. GIF files are limited to 192 MiB. On a lower-memory phone, use smaller dimensions and close other apps before importing a long animation.
- If the gallery cannot save, use **Save copy** to write a separate `.sora` file before leaving the painting. Make room for the app and retry.
- If the studio stays on the opening screen, update Android System WebView and Chrome, then reopen Soratelier. Keep backups in Files before changing any app storage.
- Install updates over the existing app using the same signing identity. Keep the original APK and your project backups.

This build uses Android’s system document picker. It requests no Android permissions, including Internet access. [About the system file picker](https://developer.android.com/training/data-storage/shared/documents-files)
