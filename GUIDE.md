# Soratelier 2.7 for Windows

| To start | Use |
|---|---|
| Switch between light and dark | **Ctrl+Shift+L** or the moon or sun in the toolbar |
| Choose colors and canvas surround | **Canvas → Appearance** |
| Browse recent work | **Ctrl+Shift+O** or **File → My paintings** |
| Edit shadows, glow and colors | **Create → Layer effects** |
| Import the six study brushes | **File → Studio kit → Lantern Ferry kit** |
| Crop without scaling | **Canvas → Crop & extend** |
| Start an animation | **Create → Frame animation** |
| Preview or export the animation | **F9** |
| Open a floating reference | **Ctrl+R** |
| Star a brush | Click the brush name, then its star |
| Draw an editable path | **N** or **Create → New vector layer** |
| Add or change lettering | **T** |
| Draw in perspective | **O** |
| Set up a comic page | **C** or **Create → Comic panels** |
| Try all four tools | **File → Open comic study** |
| Put the current layer in a folder | **Ctrl+G** |
| Add a mask | Square mask button above **Layers** |
| Make a new brush | **B → brush name → Create** |
| Open a PSD | **File → Open Photoshop PSD** |
| Save a layered PSD copy | **Export → Photoshop (.psd)** |
| Save the editable Soratelier project | **Ctrl+S** or **Ctrl+Alt+S** for Save As |

## Set up your workspace

Open **Canvas → Appearance** or use the arrow next to the moon or sun on wider windows. On a narrow window, open the menu and choose **Appearance**. In **My paintings**, the sliders button opens the same choices under **Drawing preferences**.

- **System** follows the device, including changes while the studio is open. It is the default. Use the moon, sun or **Ctrl+Shift+L** to pick a fixed mode. Choose **System** again to resume automatic changes.
- **Light** and **Dark** stay fixed. A higher contrast brush sample in Dark helps distinguish brush tips without changing your paint color.
- **Accent color** highlights the selected tool, active layer and main actions. Pick Iris, Ocean, Jade, Orchid, Rose or Amber.
- **Canvas surround** controls the space beyond the canvas. Use **Dot grid** to see the workspace, **Plain** to remove the dots, or **Gray** for neutral gray in both modes.

Changes apply immediately. Click **Done** to return to painting. The settings stay in the local application or browser profile. If storage is unavailable, changes last for the current session. They do not change artwork, project history, exported images or the timelapse.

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

Use **Canvas → Crop & extend**. Drag a corner, edge or the frame interior. Enter exact dimensions, choose an aspect ratio or snap the frame to one of nine anchor positions. **Selection** frames the selection’s bounding rectangle. **Trim visible** uses the current visible artwork, ignoring white paper. **Add border** expands all four edges by the entered amount. Choose white or transparent paper.

The crop affects every layer, mask and animation frame, including hidden ones. Review other frames before committing a tight crop. Pixels outside the new frame are discarded when applied. Undo is available in the current session. For an independent original, save a separate project first. Use **Resize painting** to resample instead.

### Carry a brush library

Open **File → Studio kit → Lantern Ferry kit** and select **Add to library**. The collection contains six saved brushes, two palettes, three gradients and six favorite markers. Find **Firefly trail**, **Willow sprig**, **Silk lantern**, **River glints**, **Distant swallows** and **River reeds** in the brush library’s **Saved** tab.

From **Studio kit**, select categories and choose **Export kit**. Transfer the resulting `.sorakit` file to the other device. Open **File → Studio kit → Import kit**, review the counts and choose **Add to library**. Import skips matches and renames conflicts. A saved brush must travel with its favorite marker unless it is already in the destination library. The limits are 32 saved brushes, 32 palettes and 36 gradients. Kits exclude your paintings and recent color history.

### Keep effects editable

Use **.sora** on version **2.6 or newer** on both devices. Earlier releases can ignore the effect settings and drop them when saving. PNG, JPEG, animation frames, PSD and OpenRaster render the visible effects into pixels. SVG exports the original editable shapes without the raster effects. Keep a .sora original for live adjustments and save a PNG for a visual reference, especially if the other device has different fonts.

## Start with Lily Pond

Press **Ctrl+Shift+O** or click the four squares next to the Soratelier logo to open **My paintings**. Choose **Lily Pond** under **Studio studies**. The sample opens as your own editable copy. Press **F9** to watch the koi swim through 30 frames at 12 fps, then pause and drag the slider to inspect a pose. Close the player and select a frame to paint on it. The water and flowers stay fixed.

### Animate your own painting

1. Choose **File → New canvas** and check **Frame animation**. Start at 800 × 600 for a short loop. In an existing painting, choose **Create → Frame animation** to animate a layer, add a blank frame or turn eligible visible layers into frames.
2. Paint a pose. Click **+** on the timeline for a blank frame or click the overlapping squares to duplicate the current pose. Scroll over the thumbnail strip to move along the timeline.
3. Click the overlapping circles for **Onion skin**. The previous drawing appears pink and the next drawing appears blue. Use **Tint** to adjust their strength. The guides stay out of every export.
4. Click the frame counter or the selected thumbnail for **Speed**, **Hold**, **Playback**, reordering and deletion. A hold of 3 at 12 fps keeps the pose on screen for a quarter of a second. Choose **Loop**, **Ping-pong** or **Play once**.
5. To combine paint, text, a mask and vector lines in a single pose, put those layers in a top-level folder and make it a frame. The timeline plays from the bottom of the layer stack up. Ordinary layers stay visible across all frames. Use the layer menu to change a frame to a fixed layer or animate a fixed layer.
6. Choose **Hide timeline** when you need more space. The filmstrip button beside zoom brings it back.

| Keyboard action | Shortcut |
| --- | --- |
| Open My paintings or return to the canvas | Ctrl+Shift+O |
| Return from the gallery | Esc |
| Previous or next frame | Comma or period |
| New blank frame | Alt+N |
| Duplicate frame | Alt+D |
| Preview and export animation | F9 |
| Open reference controls | Ctrl+R |

### Save or share an animation

Press **Ctrl+S** for an editable **.sora** project. On Windows, use **Ctrl+Alt+S** to save a new file. Use version **2.5 or later** on both devices to preserve animation timing. Transfer the file to your Android device and open it from **My paintings → Open**. Older compatible editors can display the layers but may discard timing when saving. Keep an original copy.

Press **F9** or use **Export → Animation** for a rendered file.

| Format | Use |
| --- | --- |
| GIF | Animated image up to 960 px on the long edge. Each frame uses up to 256 colors. GIF transparency is on or off. Delays round to hundredths of a second. |
| WebM | One cycle of VP8 video up to 1920 px on the long edge. Transparent areas appear white. |
| PNG sheet | A grid in playback order, left to right and top to bottom. The player shows cell dimensions before export. A hold does not duplicate a cell. Large sheets scale down to fit the size limit. |
| Still PNG | Pause or scrub to a frame to export that drawing and all fixed layers at full resolution. |

**Open** a GIF to edit its frames. Delays of 20 ms or longer are preserved. Missing or very short delays use 100 ms. Changing **Speed** replaces all imported delays. Changing **Hold** affects one frame. **Import image as layer** takes the first picture only.

**Timelapse** records how you painted. **Animation** plays your chosen poses. Press **P** for your recording or **F9** for the animation. A .sora file can contain earlier, hidden or undone artwork in its recording. Clear the recording before sharing a project if that matters.

**Export → Share PNG…** saves the visible image to a location you choose and opens Windows Share. You select the app or recipient. If sharing is unavailable, you still have the exported file.

### References and colors

- Press **Ctrl+R** or choose **Create → Reference image**. Open an image or take a snapshot of the canvas. Drag the title bar to reposition it or the lower right corner to resize. Scroll to zoom, drag to pan and click to sample a color. The top buttons fit, mirror, minimize and close the reference. Restore a minimized reference with the small picture button. References stay out of the painting, timelapse and exported files. Switching paintings or closing the app clears the reference.
- In **Color**, select **Studio**, **Recent colors** or one of your palettes. **+** adds the current color. Use **…** to make a named palette, rename one, remove a color or extract up to nine colors from a reference or canvas. You can keep up to 32 palettes of 36 colors each.
- Click a brush name to open the library. Star your most-used brushes and find them in **Favorites**. Click the star again to remove one.
- For a touchscreen, open **Canvas → Drawing preferences**. Turn finger drawing off to pan with one finger and draw with the pen. With finger drawing enabled, hold on the canvas to pick a color. Use two fingers to zoom or pan, tap with two to undo, or tap with three to redo. You can disable these shortcuts individually by type.

### Find and protect your work

The editor starts with the most recent local project. The first launch of this version copies an existing single-project autosave into **My paintings** and leaves the previous data intact. The initial Cape Solace demo is added to the gallery when you edit it.

- Search by name, sort by date, name or size, or select **Animations** to see projects with a timeline. Click **…** on a painting to pin, duplicate, save a separate .sora copy or delete the local copy. Deleting a gallery item keeps separate files on disk.
- The gallery, preferences, palettes and brush favorites are local to this installation or browser profile. Keep independent **.sora** backups of important work. A gallery copy and a file on disk can diverge. The first save from a restored gallery project lets you choose a destination.
- The undo stack remains available when you visit the gallery and return to the same open painting. Switching projects or restarting clears the undo stack.

## Draw an editable comic

Open **File → Open comic study** to try *Air Mail*. Use **Ctrl+S** to save your own copy. The study starts with the panel layer selected. Click a frame to see its controls. Press **T** and click *For me?* to change the line. Press **O** and turn on **Show grid** to see the horizon. The study opens with snapping and the grid off.

### Vector layers · N

1. Choose **Create → New vector layer**. Freehand strokes, pen curves, straight lines, rectangles and ellipses become individual paths. Press **N** to switch to the Vector tool. Drawing a new path on a paint layer starts a new vector layer.
2. Use the nib for the Bézier pen. Click to place corners and drag to bend the line. Click the first point to close a shape or use **Finish** or **Enter** for an open path.
3. Choose the arrow to select a path. Shift-click another path to add or remove it. Drag from empty space around several complete paths to select them. **All** selects every object in that layer. Use the lower controls to duplicate or delete the selection, or to move a single path forward or backward.
4. Choose **Points**. Drag a point or its gold handles. Hold **Shift** while dragging a handle to adjust just one side. Tap a segment to add a point. Select a point to smooth it, make a corner, insert a neighbor or delete it. **Style → Point width** changes the width at that point.
5. **Style** controls the stroke and fill, line ends, corners, opacity, pressure and smoothing. On a vector layer, **B** draws a path with the current brush size and opacity. **E** removes entire paths that the eraser touches. Use a paint layer for textured brush tips, wet paint and partial pixel erasing.

Drag selected objects to move them. Corners resize proportionally. Hold **Shift** to stretch while dragging a corner, or to rotate in 15° steps while dragging the round handle. Arrow keys nudge by one pixel and **Shift** increases the step to ten. **Ctrl+T** shows the object handles. The layer strip above the thumbnails returns to editing.

### Editable text · T

- Click empty space to place text. Type multiple lines or set **Wrap** to a width in pixels. Zero keeps your explicit line breaks. Pick a typeface or type an installed font name. Adjust size, bold, italic, underline, alignment, letter spacing, line height, fill and outline. **Ctrl+Enter** applies changes.
- Use **T** and click the words again to edit the same layer. Drag to move it. Changing the words keeps the layer’s position, scale and rotation.
- Choose **Speech**, **Oval speech** or **Caption** for a balloon or caption box. Adjust paper, padding and border, then drag the gold point on the canvas to position a speech tail.
- Fonts come from your computer. Install the same faces on another computer for consistent text after editing. Projects keep a rendered image of each layer alongside the editable text.

### Perspective ruler · O

Choose **Create → Perspective ruler** or the horizon icon near Symmetry. One point supplies a vanishing point plus horizontal and vertical directions. Two points supply two vanishing points and a vertical. Three points let all three directions converge.

- Choose **Move vanishing points** and drag the colored letters. Zoom out to position a point beyond the page. **Done** or **Enter** applies the change. **Esc** cancels it.
- **Auto** locks to the nearest direction when a stroke begins. Choose a letter, Horizontal or Vertical to force a direction. The ruler works with the paint brush, straight lines, vector freehand and pen anchors. Hold **Ctrl** before starting a stroke to bypass snapping.
- **Show grid** and **Snap strokes** work independently. Adjust grid density with **Lines** and brightness with **Opacity**. Guides stay out of exported images, PSD files and timelapse frames.

### Comic panels · C

Choose **Create → Comic panels** for a single frame, grid, feature page, manga page, diagonal layout or free layout. Set margins, visible gutter width, border and color. Turn off **White gutters** for transparent margins and gaps.

- **C** opens the panel tools. Select **Frame** to draw another rectangle or **Split** to cut across one frame. Hold **Shift** to make a horizontal or vertical cut. **Style → Cut gap** controls the next cut.
- **Corners** lets you drag, add and remove corners. Keep the shape convex. Shift-click frames with the selection arrow to move them together.
- Click a frame and choose **Paint inside**. The new paint layer sits just below the panels and its mask copies the frame outline at that moment. Moving or cutting the frame later leaves the paint mask intact. Use **Select** to make a selection from the current frame when working on another layer.

### Save your editable copy

Save a **.sora** project to retain paths, lettering, panels, perspective settings, masks, folders and the recorded timelapse. Projects that use the new objects or perspective require **Soratelier 2.4 or later**. The app still reads older projects. If a recovery notice appears, save to a new filename and keep the original.

- **Export → Current layer SVG** writes the active vector, text or panel layer as a standalone drawing. Ordinary curves stay paths. Pressure strokes become filled outlines. Lettering uses SVG text. An enabled layer mask is embedded as an image. Other layers and their blending are excluded. SVG is export-only.
- **PSD** keeps the layer stack and masks. Text, panel borders and vector artwork become rendered pixels in each corresponding layer. **OpenRaster** also combines folders and applies masks. PNG and JPEG capture the visible image.
- Filters and some paint tools require pixels. Choose **Add layer** to keep editing the original objects. **Convert to pixels** and layer merges bake the artwork. **Ctrl+Z** restores it while the action remains in history.

## Example files

Open **Lantern Ferry.sora** for a ten-layer painting with editable lighting. **Lantern Ferry.png** is the reference image. Import **Lantern Ferry.sorakit** from **File → Studio kit** to add the matching brushes, palettes and gradients.

Extract **Soratelier-Examples.zip**. Open **Lily Pond.sora** in version 2.6 or later and press **F9**. The matching GIF shows the finished loop. The .sora contains all 30 poses and two fixed layers.

Open **Air Mail.sora** in Soratelier 2.6 or later, choose the layer **Flight · paper plane**, and click **Edit** just above the stack. With the selection arrow, drag around the large plane to select its paths. Drag a corner to scale the drawing. Try **Ctrl+Z** to restore it. **Flight.svg** contains this vector layer on its own. **Air Mail.png** shows the finished page and **Air Mail.psd** contains the eight rendered layers and white paper.

Open **Sea lavender.sora** to try folders, masks and a custom brush. The Wildflowers mask is selected. Press **B**, choose black on the Mask strip, and paint across the flowers along the bottom edge. Press **X** and paint them back. Open the Foreground folder to see the separate layers. Shift-click its mask to compare the whole group.

To try the matching brush, click the brush name, choose **Create → File…**, select **Sea lavender.sorabrush**, and press **Save brush**. Select the paint thumbnail of **Sea lavender** or create a new paint layer before stamping. The same folder structure is included in **Sea lavender.psd**.

## Folders and masks

Select a layer and press **Ctrl+G** to put it in a new folder. You can also use the folder button above **Layers** to start an empty folder. Select the folder and press **+** to add a paint layer inside it.

- Drop a row on the center of a folder to put it inside. Drop at the top or bottom edge to reorder it. **Layer menu → Move to folder…** and **Move out of folder** work without dragging.
- Use the arrow to fold or expand a folder. Double-click its name to rename it. The eye, lock, opacity, blending, duplication and mask controls can act on the whole folder.
- **Pass through** lets the contents blend with the layers below the folder. **Normal** blends the folder’s contents together first. **Merge folder** turns the visible contents into one paint layer. This can change how blending looks against the background.
- **Ctrl+Shift+G** ungroups the selected folder. This removes the folder’s own mask and opacity settings. **Ctrl+Z** undoes the change.

### Paint a mask

1. Select the layer or folder. Optionally draw a selection with **A** or use **W** to pick matching pixels.
2. Click the square mask button above **Layers**. The mask starts white if there is no selection. With a selection, only the selected area shows. **Hide all with mask** and **Hide selection with mask** are available from the layer menu.
3. The highlighted thumbnail is the edit target. Press **B** to paint. Use the **Mask** strip to choose black to hide, white to reveal or gray for partial visibility. **X** switches to the opposite tone. **I** samples a shade from the mask. Erasing a mask hides paint.
4. Click the paint thumbnail or the **×** in the Mask strip to return to the layer. The paint and its mask are separate targets for Move, Free transform and filters.

| Action | How to do it |
|---|---|
| View the mask in grayscale at canvas size | Alt-click its thumbnail or use the eye in the Mask strip. Click **Mask only** to see the painting again. The preview stays out of exports and replay. |
| Temporarily bypass a mask | Shift-click its thumbnail. Repeat to enable it. |
| Change mask strength | Right-click its thumbnail and adjust **Density**. |
| Reverse a mask or use it as a selection | Right-click the mask and choose **Invert mask** or **Select from mask**. Selection uses the lighter half of the grayscale range. |
| Remove a mask | **Delete mask** keeps the underlying paint. **Apply mask** permanently combines the current mask and density with a paint layer. Undo is available during this session. |

## Create a brush

Press **B**, click the current brush name and choose **Create**.

- Draw on the tip with the pen and eraser, choose a starter shape or use **File…** to load a PNG, JPEG, WebP, BMP or `.sorabrush` file. **Ctrl+Z** undoes a tip edit. The fit button centers and scales your mark.
- **Layer** samples the active target. When a selection exists, this button becomes **Selection**. **Merged** samples the visible artwork without the paper. It respects the same selection. Choose **Transparency**, **Dark on light** or **Light on dark** to turn the source into a single-color stamp.
- Try a stroke on the test pad. **Brush** controls size, opacity, spacing, angle, hardness and stabilization. **Variation** changes scatter, angle, size and ink from stamp to stamp. **Pressure** controls minimum size and the pressure curve. Enable **Turn with stroke** for directional tips.
- Give the brush a name and choose **Save brush**. The **Saved** shelf holds up to 32 custom brushes and saved presets. Use the pencil icon next to a custom stamp to edit it or save a copy.
- **Export brush** writes a portable `.sorabrush` file. To add it on another computer, choose **Create → File…**, open the file and press **Save brush**. The library is local to each app profile. Sharing a painting does not transfer your brushes.

## Photoshop files

Choose **File → Open Photoshop PSD** to open a `.psd`. **Export → Photoshop (.psd)** writes a layered copy. Save a `.sora` master for Soratelier-specific settings, the mask editing target and the timelapse. Keep the original PSD if you need to edit its Photoshop-specific features later.

- Exports use **8-bit RGB** with a saved composite, raster layers, folders, grayscale masks, opacity, visibility, clipping, supported blend modes, layer names and basic locks. White paper exports as a locked **Paper · White** layer. Transparent paper keeps transparency.
- Larger channel depths and other readable color modes convert to 8-bit RGB. Color profiles, blending and partial transparency can look different. Layer pixels beyond the document edges are cropped.
- Text, shapes and smart objects use their saved pixels when present. Photoshop adjustment controls, vector masks, layer styles, animation and other specialized metadata do not round-trip. Check the import notes. Some documents include a locked **PSD reference** layer for comparison. Oversized stacks can open as a single saved composite if the file contains one.
- Open standard PSD files up to 512 MiB. PSB is unsupported. The editing limits are 8,192 pixels per side, 16,777,216 pixels per canvas, 100 layer and folder entries, 24 levels of nesting, 100 paint and mask surfaces, and 100 million pixels across those surfaces. Large files can require substantial memory.
- Projects with folders, masks or the Hue, Saturation, Color or Luminosity modes require at least 2.3. Editable objects and perspective guides require 2.4. Flat projects using the earlier features retain their earlier format. OpenRaster export combines folder contents and applies masks to the visible paint.

## Selection, transform and effects

| Tool | Shortcut | How to use it |
| --- | --- | --- |
| Lasso | A | Draw around the area you want to edit and release to close the outline. |
| Magic Wand | W | Click a color. Adjust Tolerance to include or exclude nearby shades. |
| Free transform | Ctrl+T or D | Drag to move, use the handles to resize or rotate, or choose Distort to move individual corners. |
| Liquify | Q | Choose Push, Expand, Pinch, Twirl left, or Twirl right. Adjust Size and Strength, then drag over paint. |
| Filters | F | Choose a thumbnail, tune the sliders, and hold Before to compare with the original. |

### Select a subject

Start with **W** and click the subject or its background. Leave **Connected** on for a single patch. Turn it off to include matching colors everywhere. **All layers** samples the visible painting. Turn it off to sample the active layer, including transparent regions. You can change these settings after the click while the Wand is still active.

Use **A** for freehand cleanup or **M** for a rectangle. The four buttons above the canvas choose Replace, Add, Subtract, or Intersect. A modifier applies only to the current gesture. Hold **Shift** to add, **Alt** to subtract, or **Shift+Alt** to intersect. Switch back to Replace to start a new outline.

* **Ctrl+Shift+I** inverts the selection. This is useful if you selected the background first.
* The **Selection** menu can grow or shrink the edge by one pixel. It can also copy the selected paint to another layer.
* **Ctrl+D** clears the outline. **Delete** clears the selected paint on an unlocked layer. A selection can contain holes and separate islands.
* A selection stays active when switching tools. It limits brushes, erasing, Smudge, Blur, Liquify, shapes, fills, gradients and filters. It also determines which pixels Move, Free transform and the clipboard pick up.

### Choose the layer

Select a visible, unlocked layer with paint on it. **All layers** controls what Magic Wand reads. The active layer still determines where you paint. In the starter example, **Paint here** is deliberately blank.

On a paint layer or mask, **Free transform** and **Filters** show the editing target at the top of the panel. If the active layer has no paint in the target area, the panel can start on **Visible copy**. That option combines the visible paint onto a new layer when you apply the result. The original layers stay in the project and are hidden. **Ctrl+Z** restores their visibility. Liquify has a separate **Copy visible** button that creates a layer immediately. It hides the originals only on transparent paper. You can also select the specific painted layer you want to edit.

### Transform or reshape

Drag inside the frame to move it. Arrow keys nudge it by one pixel, or ten with Shift. Use **Link** to keep the proportions when dragging a corner or typing a dimension. Hold Alt to resize about the center. Drag the round handle to rotate, holding Shift to snap to 15° steps. The panel also has numeric controls, quarter turns, and horizontal and vertical flips.

Choose **Distort** or hold Ctrl while dragging a corner to change perspective. Drag an edge in Distort to move both of its corners. Use **Nearest pixel** for pixel art and **Smooth** for illustrations. Check the canvas edges before applying. Anything moved off the canvas is cropped. Turn off Alpha Lock before transforming a layer.

Liquify works directly on paint. **Push** follows your drag. **Expand** and **Pinch** move paint away from or toward the center. The two **Twirl** modes rotate it in opposite directions. Use a small brush for details or a large brush at low strength for a gentle change. Symmetry works with all five modes. One stroke takes one Undo.

### Filter and compare

The gallery builds thumbnails from your painting. Scroll the grid or choose a category. **Strength** blends the result with your original paint.

* **Color** includes brightness and contrast, hue and saturation, grayscale, invert, sepia, duotone, color balance and levels.
* **Detail** includes Gaussian blur, sharpen, soft glow and motion blur.
* **Style** includes pixelate, posterize, film grain, RGB shift, vignette, ink edges and threshold.

For both Filters and Free transform, hold **Before** to compare, use **Reset** to return to the starting settings, then choose **Apply** or **Cancel**. **Esc** cancels a drag or preview. Each applied edit can be undone with **Ctrl+Z** and redone with **Ctrl+Y**. Apply an effect before opening another one to stack them.

### Save and replay

**Ctrl+S** saves the layered `.sora` file. **P** opens timelapse replay. The project saves committed paint and recorded edits. Earlier frames can include work that you hid or undid. Pause and clear the recording before sharing a file if you want to leave that history out. The current selection, outline, on-canvas handles, temporary previews and undo history are session controls. They stay out of the exported artwork.
