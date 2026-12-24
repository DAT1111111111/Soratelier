# Soratelier 2.4

Soratelier is an independent, offline drawing studio for modern desktop browsers. Open **Soratelier.html** directly in Chrome or Edge. A server, account, or package installation is unnecessary.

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

**Save** downloads the layered `.sora` file. **P** opens timelapse replay. The project saves committed paint and recorded edits. Earlier frames can include work that you hid or undid. Pause and clear the recording before sharing a file if you want to leave that history out. The current selection, outline, on-canvas handles, temporary previews and undo history are session controls. They stay out of the exported artwork.

## Performance changes in 2.1

Soratelier combines coalesced stylus samples, redraws changed areas of the layer stack and stores smaller undo patches. The brush library prepares visible previews first. The project writer freezes all layers together, encodes changed layers in background workers when available and reuses the unchanged images between saves. Each .sora file is a complete, independent project compatible with version 2.0.

## Start painting

On first launch the editable 1440 × 1080 painting *Cape Solace* opens with a blank **Paint here** layer. Use **File → New canvas** for a blank document. The white background can be hidden from the bottom of the layer stack. On a small screen, open the stacked-sheets button for the color and layer panels.

## Painting tools

For a guided example, choose **File → Open symmetry study**. The nine layers of *Midnight Bloom* are editable. Select **Timelapse** and press **Play** to see the 61 frames. The empty top layer has eight-fold kaleidoscope symmetry with its guides hidden. Save any current work to a named file before switching paintings.

### Brush library

Press **B**, click the brush name, then search or choose a category. **Enter** selects the first matching brush. Each card previews a pressure stroke. Use the sliders icon next to Opacity to adjust a brush. Stamp tips support spacing, scatter, angle and rotation along the path. **Save as custom brush** keeps a named copy locally. Up to 32 custom brushes can be stored. Resetting a tip leaves saved presets intact.

| Group | Brushes |
|---|---|
| Ink | Studio Pen, Fineliner, Tapered Ink, Broad Nib, Chisel Marker, Pixel Square |
| Sketch | Pencil, Chalk, Charcoal, Rake |
| Paint | Dry Gouache, Edge Wash, Airbrush, Fine Spray, Ink Splatter |
| Pattern | Halftone, Stitches, Dot Chain, Starlight |
| Nature | Leaves, Meadow, Blossom |

Fineliner and Pixel Square hold a uniform diameter. Tapered Ink also responds to speed with a mouse. Airbrush builds up as it moves. For pressure-sensitive tips, **Min. size** sets the lightest diameter as a percentage of full size. A higher **Curve** setting needs a firmer press to reach the same width.

### Smudge and blur

Press **S** for Smudge and drag from one color into another. Press **K** for Blur and paint along the edge you want to soften. Size controls the area. Strength controls how much color moves or softens. The stabilizer and hardness sliders are in the tool settings. Both tools respect selection boundaries and Alpha Lock.

These tools sample paint on the active layer. A blank layer has nothing to blend. **Copy visible** creates an editable composite above the original layers. If the paper is transparent, the original layers are hidden so that translucent areas keep their original opacity. Undo the copy to restore the original visibility in one step.

### Symmetry

Press **Y**. Choose Vertical, Horizontal, Four-way, Angled, Radial or Kaleidoscope. The last two offer 2 to 12 sectors. Each kaleidoscope sector has a reflected pair, up to 24 simultaneous strokes. Choose **Place center** and click or drag on the painting. **Esc** cancels placement. **Reset** centers the guide and resets its angle. Hide the guides without disabling symmetry or choose **Off** to paint normally.

Brush, eraser, smudge, blur, liquify, line, rectangle and ellipse follow the ruler. Undo reverses all copies of one stroke together. Guides and cursor circles stay out of images and video. The ruler is saved with the project.

### Timelapse and privacy

Press **P** to review the painting. **Space** plays or pauses, **←** and **→** step through frames, and **Home** and **End** jump to the start or finish. Drag the timeline to scrub. The speed selector applies to playback and export. **Save frame** writes a still PNG at the recording resolution. **Export video** creates a silent WebM video with transparency composited on white. Speed ranges from 0.25× to 8×.

Recording starts automatically. Soratelier records visible painting changes locally, including intermediate stroke samples, layer changes, undo and redo. It skips idle time. It does not record other windows, menus, the pointer or audio. **Recording** pauses capture. **Paused** resumes with the current painting.

**A shared .sora project can expose earlier work, including things you hid or undid.** To share a project without earlier frames, pause recording, choose **Clear recording**, confirm, and save a separate copy. Clearing keeps the current painting and all its layers. It cannot be undone. Use PNG to share only the final visible image. Invisible layers are still editable in the project.

Replay starts from the current painting when you open a version 1 project, an image, or an imported document. The bundled *Cape Solace* example shows the layers assembling. Recording uses an even-sized canvas up to 1280 pixels on its longer side. Resizes preserve the original recording frame. Long or complex sessions thin older frames to stay within the replay budget of 80 MiB, 7,200 frames and about 201 million pixel updates. Editing and full-size PNG export use the original layer resolution.


## Layers and editing

* The highest row appears on top. Use **+** to add a layer. Drag a row or use the up and down buttons to change its position. Double-click the name or choose **Rename layer** from the layer menu.
* The eye toggles visibility. The three controls beside the blend menu clip to the underlying layer, lock alpha, and lock the layer. Clip places a layer inside the nearest unclipped layer below. Alpha Lock lets you recolor existing paint and protects transparency. Turn it off before erasing.
* The layer footer includes duplicate, merge down, and delete. Merge down bakes the two visible layers into a Normal raster. If either depends on a special blend with lower layers, the result can change. Undo restores the pair.
* Rectangle, Lasso and Magic Wand selections limit raster strokes, shapes and fills. Move drags a whole layer or selected pixels. Flip, Rotate and Scale affect the whole active layer about the canvas center. Out-of-bounds pixels are cropped. Text and vector layers keep their editable object data and can extend beyond the page.
* The eyedropper samples visible color when a paint layer is active. Fill works on adjacent pixels. **All layers** uses the visible result for the fill boundary. The gradient runs from the foreground to the second color. Swap with X. Hold Shift while dragging a shape to constrain its proportions or angle.

## Keep your work

**Save** downloads a layered .sora project. **File → Open** loads it again. Save a file before you close a session, switch browsers, move the HTML, or replace a project. The studio keeps just one local browser autosave. Browser storage can be cleared, limited or disabled. Custom brushes and the autosave are separate from project files. Undo history and selection do not survive reopening.

| Format | Support |
|---|---|
| .sora | Native layered project with editable vectors, text, comic frames, perspective, folders, masks, pixel data, names, order, active layer, opacity, blending, visibility, clipping, locks, paper, symmetry and optional timelapse |
| .psd | Import Photoshop documents and export 8-bit RGB layered copies with masks and folders |
| .sorabrush | Import and export custom stamps in the brush creator |
| .ora | OpenRaster interchange. Soratelier bakes masks and folder interiors into raster layers. Import can expand groups. Some modes and clipping vary between editors |
| .ipv | Read-only import of supported raw ibisPaint snapshots. Oversized rasters may be reduced. Unsupported records may require preview fallback. Review import warnings |
| .svg | Export the current editable layer with paths, text or frame borders |
| .png | Full image, transparent image or raw current layer |
| .jpg | Flattened over white |
| .webm | Timelapse video export in VP8 with a white background |

Other common bitmap images can be opened as documents or imported as layers. The studio does not write native ibisPaint projects, recover earlier drawing sessions from imported files, open IPVZ archives or reconstruct original paths from imported raster images. It has an original brush renderer. Effects in imported documents can look different.

The canvas must fit within 8192 pixels on a side and 16,777,216 pixels in area. The layer and mask limits above also apply to local projects. Smaller devices may need a smaller canvas. Undo keeps up to 80 actions subject to a memory budget. Complex documents and large exports can use substantial RAM.

## Controls

| Shortcut | Action |
|---|---|
| B / E | Brush / Eraser |
| S / K | Smudge / Blur |
| Y / P | Symmetry / Timelapse |
| [ and ] | Adjust brush size |
| I or hold Alt while clicking | Sample visible color |
| X | Swap foreground and background |
| G / J | Fill / Gradient |
| R / U / L | Rectangle / Ellipse / Line |
| T | Add and edit text |
| N | Vector drawing and path editing |
| C | Comic panel tools |
| O | Perspective ruler |
| M / V | Rectangular selection / Move |
| A / W | Lasso / Magic Wand |
| Ctrl+Shift+I | Invert the selection |
| D / Q / F | Free transform / Liquify / Filters |
| Ctrl+A / Ctrl+D | Select all / Deselect |
| Ctrl+C / Ctrl+X / Ctrl+V | Copy / Cut / Paste using the internal pixel clipboard |
| Ctrl+Z / Ctrl+Shift+Z | Undo / Redo |
| Ctrl+J / Ctrl+E | Duplicate / Merge down |
| Ctrl+S / Ctrl+Shift+S | Save layered file / Export PNG |
| Wheel or pinch | Zoom around pointer |
| H or hold Space | Pan |
| 0 / 1 | Fit canvas / Actual size |
| Tab / Esc | Focus mode / Back or cancel |
| ? | Shortcut guide |

Some browser-reserved shortcuts require the menu instead.

