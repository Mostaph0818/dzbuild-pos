# mizanpos brand assets

The mizanpos mark is a golden balance (scales) over a white receipt, on dark
green, with decorative diamonds. The wordmark is "mizanpos" in a green-to-gold
gradient, with a gold diamond over the "i" and a curved line underneath.

| File | Use |
|---|---|
| `mizanpos-mark.svg` | Mark only: app icon, favicon, tray, avatars. |
| `mizanpos-logo-horizontal.svg` | Horizontal logo: README, docs, app header. |
| `app-icon.png` | 1024 × 1024 raster of the mark, regenerated at build time. |
| `gen-mizanpos-icons.mjs` | Regenerates every icon (PNG + ICO) from the SVGs. |

Regenerate the icons with:

```sh
node assets/brand/gen-mizanpos-icons.mjs
```

The release build runs this script before bundling, so the installer, desktop
and taskbar always carry the mizanpos icon.

Based on DZBuild POS. Not affiliated with DZBuild. See
[TRADEMARKS.md](../../TRADEMARKS.md).
