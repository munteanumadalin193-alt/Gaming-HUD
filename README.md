# Gaming Tweaks

In JinSB, refresh your existing Gaming HUD source. For a new installation, open **Sources → +** and paste this address.

```text
https://raw.githubusercontent.com/munteanumadalin193-alt/Gaming-HUD/main/repo.json
```

## Blue Crosshair 1.1.0

Choose Cross + dot, Cross, Dot or Image. Adjust size and opacity in the tweak settings. The marker is fixed to the centre of the screen and stays visible across apps while enabled. Turn it off after playing. Use only where the game permits overlays.

### Use your own image

1. Download [Import.html](./Import.html) and open it in a JavaScript-capable browser. The GitHub code viewer only displays the source.
2. Pick an image and tap **Copy image code**. A transparent PNG keeps the background clear. The importer fits the picture into a 96 × 96 PNG on your device.
3. Open **Blue Crosshair** settings, paste into **Image code**, select **Style → Image**, and adjust **Image size**.

If Files only shows a preview on iPhone, you can use Apple Shortcuts instead. Start with a square image. Add Select Photos, Resize Image (96 pixels wide), Convert Image (PNG), Base64 Encode and Copy to Clipboard. Run it and paste the result into Image code. Keep the image code private. It contains the picture itself.

Invalid or oversized images fall back to Cross + dot. The tweak accepts PNGs up to 256 pixels on each side and 65,536 Base64 characters.

## Gaming HUD 1.0.0

Shows battery status and local time. UI FPS measures SpringBoard display callbacks. It cannot measure game FPS. Turn off **Show UI FPS** if the counter displays a dash.

## Package layout

The two source folders are [Crosshair](./Crosshair) and [GamingHUD](./GamingHUD). The shared [index](./repo.json) lists both built packages with their SHA-256 digests. Build individual sources into separate output directories before merging the package lists.

The crosshair has been checked with a simulated bridge. Physical device testing is still needed.
