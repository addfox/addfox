# Manifest

`manifest` declares the extension manifest, which ends up as the `manifest.json` in the build output.

There are three ways to write it:

- **inline object**: put the manifest fields in the config
- **split by browser**: separate Chrome and Firefox manifests
- **file paths**: point at manifest files

You can also **omit it entirely** and let the framework load the manifest from the source directory.

## Type and default behavior

- **Type**: `ManifestConfig | ManifestPathConfig | undefined`
- **Default**: when omitted, the framework looks in `appDir` and its `manifest/` subdirectory:
  - `manifest.json`: base config, for a single browser or fields shared by both
  - `manifest.chromium.json`: Chrome overrides
  - `manifest.firefox.json`: Firefox overrides

At build time the framework merges the branch for the browser you pass with `-b` and writes `outputRoot/outDir/manifest.json`.

## Configuration styles

### 1. Single object (one browser, or shared fields)

All fields in one object. The framework injects entry paths for you.

```ts
// addfox.config.ts
import { defineConfig } from "addfox";

export default defineConfig({
  manifest: {
    name: "My Extension",
    version: "1.0.0",
    manifest_version: 3,
    permissions: ["storage", "activeTab"],
  },
});
```

Injected paths by entry:

- `action.default_popup` → `popup/index.html`
- `background.service_worker` → `background/index.js`
- `content_scripts` → `content/index.js`

> Entry paths such as `popup/index.html` are computed by the framework from [entry](/guide/entry/file-based) and [outDir](/config/out-dir). Keep the manifest fields semantically correct and let Addfox fill in the paths.

### 2. Split by browser (chromium / firefox)

Use this when Chrome and Firefox need different values:

```ts
// addfox.config.ts
export default defineConfig({
  manifest: {
    chromium: {
      name: "My Extension",
      version: "1.0.0",
      manifest_version: 3,
      action: { default_popup: "popup/index.html" },
      background: { service_worker: "background/index.js" },
      permissions: ["storage"],
    },
    firefox: {
      name: "My Extension",
      version: "1.0.0",
      manifest_version: 3,
      action: { default_popup: "popup/index.html" },
      background: { service_worker: "background/index.js" },
      permissions: ["storage"],
    },
  },
});
```

The branch follows the CLI flag:

- `addfox dev -b chrome` uses `chromium`
- `addfox dev -b firefox` uses `firefox`

### 3. File paths (relative to appDir)

Keep the manifest in standalone JSON files:

```ts
// addfox.config.ts
export default defineConfig({
  manifest: {
    chromium: "manifest/manifest.chromium.json",
    firefox: "manifest/manifest.firefox.json",
  },
});
```

Paths are relative to [`appDir`](/config/app-dir).

### 4. Omit it (auto-load)

With no `manifest` config, the framework looks for, in order:

1. `appDir/manifest.json`
2. `appDir/manifest/manifest.json`
3. `appDir/manifest/manifest.chromium.json`
4. `appDir/manifest/manifest.firefox.json`

A suggested layout:

```
app/
├── manifest/
│   ├── manifest.json           # Base config
│   ├── manifest.chromium.json  # Chrome overrides
│   └── manifest.firefox.json   # Firefox overrides
├── background/
├── content/
└── popup/
```

## Full example

### Both browsers

```ts
// addfox.config.ts
import { defineConfig } from "addfox";

export default defineConfig({
  manifest: {
    chromium: {
      name: "Tab Manager",
      version: "1.0.0",
      description: "Manage browser tabs efficiently",
      manifest_version: 3,
      permissions: ["tabs", "storage"],
      icons: {
        16: "icons/icon16.png",
        48: "icons/icon48.png",
        128: "icons/icon128.png",
      },
      action: {
        default_popup: "popup/index.html",
        default_icon: {
          16: "icons/icon16.png",
        },
      },
      background: {
        service_worker: "background/index.js",
      },
      content_scripts: [
        {
          matches: ["<all_urls>"],
          js: ["content/index.js"],
          run_at: "document_end",
        },
      ],
    },

    firefox: {
      name: "Tab Manager",
      version: "1.0.0",
      description: "Manage browser tabs efficiently",
      manifest_version: 3,
      permissions: ["tabs", "storage"],
      icons: {
        16: "icons/icon16.png",
        48: "icons/icon48.png",
        128: "icons/icon128.png",
      },
      action: {
        default_popup: "popup/index.html",
        default_icon: {
          16: "icons/icon16.png",
        },
      },
      background: {
        service_worker: "background/index.js",
      },
      content_scripts: [
        {
          matches: ["<all_urls>"],
          js: ["content/index.js"],
          run_at: "document_end",
        },
      ],
    },
  },
});
```

## Related

- [entry](/guide/entry/file-based): entry discovery rules
- [appDir](/config/app-dir): source directory
- [outDir](/config/out-dir): output directory
