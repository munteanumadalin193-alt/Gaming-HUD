# Crosshair Tweak 3.0

![Crosshair Tweak](icon.png)

Refresh the existing JinSB source. For a new install, use **Sources → +** and paste this URL.

```text
https://raw.githubusercontent.com/munteanumadalin193-alt/Gaming-HUD/main/repo.json
```

### Quick start

Choose A, B or C. Existing v2 settings and image fields use the same keys. Select one of 20 designs or Image. Turn on Gradient and choose two colours. RGB cycles both endpoints. With a picture, RGB affects the glow and preserves the picture's own colours. Adaptive opacity varies from half to all of your chosen opacity with screen brightness.

### Floating editor

Enable **Floating editor** to show a small A/B/C bar. Only the bar and its expanded panel accept touches. Turn the switch off to remove the bar.

- Tap A, B or C to switch immediately. Tap Edit to preview changes. Try the style arrows, size, motion, RGB and Centre controls.
- Drag on the bottom pad to move the marker. Tap Lock to collapse the panel and prevent further dragging. Offsets are limited to 160 points in each direction and clamped to the visible screen.
- Floating edits last for the session. Before changing settings or disabling the tweak, tap Copy and paste the CH3 code into the desired slot’s **Shared preset code** field to save it. An imported code overrides that slot's other fields. Clear the code to restore the original settings.
- Copy writes to the clipboard only on request. A picture preset includes the image data, so share only images you intend to send.

### Selected games only

This optional mode starts with Roblox selected. Add other iOS bundle IDs separated by commas. The filter checks locally and hides both windows when it cannot identify the foreground app. If the marker stays hidden in the game, turn off Selected games only. Availability depends on the iOS build. There is no automatic targeting or game input. Use overlays only where permitted.

### Crosshair Studio

Download [Import.html](./Import.html) and open it in a JavaScript-capable browser. File previews may only show a static page. No network connection is required. Preview size and drag scale are illustrative.

1. Pick a design, set colours and motion, then unlock the position to drag the preview.
2. For images, pick a PNG, JPEG or short GIF. Keep transparency or remove a solid edge colour with the tolerance slider.
3. Copy preset saves a CH3 code for the Shared preset code field. To keep a slot's own settings, use Copy image code instead, paste into Image code and choose Image. To edit a shared design, paste a CH3 code into Studio and tap Load code.
4. Use files under 12 MB. GIFs support up to 24 frames, a canvas of up to 1,048,576 pixels and averaged frame timing. Studio downscales frames to fit a 65,536-character image code. Use short, simple loops for best quality.

### Build and testing

With the Crosshair folder in the JinSB project root, run `python3 tools/make_source.py Crosshair -o public`. Publish the generated files alongside Import.html. The package ID remains unchanged.

Simulated bridge and canvas tests cover geometry, controls, game filtering, cleanup, GIF conversion and preset round trips. On-device testing is still needed for window placement, the app filter, clipboard access and performance.
