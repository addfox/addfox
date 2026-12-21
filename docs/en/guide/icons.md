# Extension icons

An extension needs a set of icons for the toolbar, the extensions management page, and the store listing.

## Sizes

Chrome recommends:

| Size | Used for |
|------|----------|
| 16x16 | Toolbar icon (favicon) |
| 32x32 | Toolbar icon on retina displays |
| 48x48 | Extensions management page |
| 128x128 | Store listing and install prompt |

Firefox also accepts:

| Size | Used for |
|------|----------|
| 19x19 | Toolbar icon |
| 38x38 | Toolbar icon on retina displays |
| 96x96 | Add-ons manager |

## Directory layout

Put the files under `public/icons/`:

```tree
public/
└── icons/
    ├── icon16.png
    ├── icon32.png
    ├── icon48.png
    └── icon128.png
```

Paths in the manifest are relative to the extension root, so `public/icons/icon16.png` is written as `icons/icon16.png`.

## In the manifest

```json
{
  "icons": {
    "16": "icons/icon16.png",
    "32": "icons/icon32.png",
    "48": "icons/icon48.png",
    "128": "icons/icon128.png"
  },
  "action": {
    "default_icon": {
      "16": "icons/icon16.png",
      "32": "icons/icon32.png"
    }
  }
}
```

## Changing the icon at runtime

```ts
// Toolbar icon
chrome.action.setIcon({
  path: {
    16: "icons/icon-active16.png",
    32: "icons/icon-active32.png",
  },
});

// Tooltip
chrome.action.setTitle({ title: "Active Mode" });

// Badge
chrome.action.setBadgeText({ text: "3" });
chrome.action.setBadgeBackgroundColor({ color: "#FF0000" });
```

## Dark mode

Ship a second icon set if the toolbar icon needs different contrast per theme:

```ts
// Follow the system theme
if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
  chrome.action.setIcon({
    path: {
      16: "icons/icon-dark16.png",
      32: "icons/icon-dark32.png",
    },
  });
}
```

## Design tips

1. **Keep it simple**: it has to read at 16px.
2. **Match the brand**: people should recognize the extension.
3. **Use contrast**: it sits on light and dark toolbars.
4. **Avoid text**: it turns to mush at small sizes.
5. **Use PNG**: transparency is supported.

## SVG icons

Chrome accepts SVG too:

```json
{
  "icons": {
    "16": "icons/icon16.svg",
    "32": "icons/icon32.svg"
  }
}
```

Some surfaces, the store listing in particular, still want PNG, so ship both.

## Icon tools

- [Figma](https://figma.com/): design once, export every size
- [Icon Kitchen](https://icon.kitchen/): generate extension icons online
- [RealFaviconGenerator](https://realfavicongenerator.net/): produce all sizes at once

## Full example

```ts
// addfox.config.ts
export default defineConfig({
  manifest: {
    name: "My Extension",
    icons: {
      16: "icons/icon16.png",
      32: "icons/icon32.png",
      48: "icons/icon48.png",
      128: "icons/icon128.png",
    },
    action: {
      default_icon: {
        16: "icons/icon16.png",
        32: "icons/icon32.png",
      },
    },
  },
});
```

## Related

- [Chrome icon guidance](https://developer.chrome.com/docs/extensions/mv3/user_interface/#icons)
- [Chrome Web Store image requirements](https://developer.chrome.com/docs/webstore/images/#icons)
