# Crosshair Tweak

![Blue crosshair icon](icon.png)

Refresh your source in JinSB and update to **2.0.0**. For a new installation, add this URL in Sources.

```text
https://raw.githubusercontent.com/munteanumadalin193-alt/Gaming-HUD/main/repo.json
```

### Presets

Choose **Active preset** and edit the settings with the matching letter. Changes are saved in JinSB. A uses the original preference keys, including your image code. B starts as a mint dot. C starts as a pulsing RGB cross. All three are customisable.

- **Style** selects a cross, dot, both or an image. The overlay stays visible across apps while enabled and passes touches through. Use only where allowed.
- **X / Y** move the marker in screen points. Positive values move right and down. Set both to zero to centre it.
- **RGB cycle** changes the colour of the marker or the glow around an image. The picture keeps its colours. Use Glow radius for a steady halo with RGB off, or set it to zero with RGB off for no glow.
- **Animation** offers Still, Pulse, Spin and Breathe. Cycle seconds sets the speed of motion and RGB. For a static crosshair, select Still and turn off RGB.

### Image import and background removal

Download [Import.html](./Import.html) and open it in a JavaScript-capable browser. The GitHub source viewer and some iPhone file previews only show a static page. The importer runs locally.

1. Choose your picture. For a transparent PNG, keep the original.
2. For a solid background, choose **Remove white**, **Remove black** or **Remove corner colour**. Adjust tolerance. Only connected edge colours are removed. Complex backgrounds may need a transparent PNG.
3. Check the preview, then copy the code. In your active preset, paste into Image code and select Image. Change Image size and Opacity to taste.

This does not change previously saved pictures automatically. Reimport the original to update them. Keep codes private. The code contains a 96 × 96 copy of the picture. As a fallback for an already transparent image, use Apple Shortcuts to select a square photo, resize to 96 pixels wide, convert to PNG, Base64 encode and copy to clipboard.

### Build

From the JinSB project root with the Crosshair folder present, run `python3 tools/make_source.py Crosshair -o public`. Publish the contents of public with Import.html. The source and package share the same icon.

Tested with a simulated bridge and canvas. Device testing is still needed.
