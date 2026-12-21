# appDir

`appDir` is the app directory, `app/` by default. It serves as the baseDir for [entry](/config/entry) and the root for manifest auto-loading.

## Type and default

- **Type**: `string | undefined`
- **Default**: `"app"` (framework convention)
- **Resolved**: Framework resolves to an absolute path, e.g. `appDir: "src"` → `path.resolve(root, "src")`.

## Usage

```ts
// addfox.config.ts
export default defineConfig({
  appDir: "src",
});
```

## Role

1. **baseDir for entry**  
   All [entry](/config/entry) paths are **relative to appDir**. E.g. `appDir: "src"` and `entry: { popup: "popup/index.ts" }` → `src/popup/index.ts`.

2. **Entry discovery**  
   When [entry](/config/entry) is not set, the framework discovers `background`, `content`, `popup`, `options`, `sidepanel`, `devtools` under appDir by directory name.

3. **Manifest auto-load**  
   When [manifest](/config/manifest) is not set in config, the framework looks for:
   - `appDir/manifest.json`, `appDir/manifest.chromium.json`, `appDir/manifest.firefox.json`
   - `appDir/manifest/manifest.json`, etc.

## Examples

### App in `src/`

```ts
// addfox.config.ts
import { defineConfig } from "addfox";

export default defineConfig({
  appDir: "src",
  entry: {
    background: "background/index.ts",
    content: "content/index.ts",
    popup: "popup/index.ts",
    options: "options/index.ts",
  },
});
```

### `app/` as source (default)

```ts
export default defineConfig({
  // appDir omitted → "app"
  entry: { background: "background/index.ts", popup: "popup/index.ts" },
});
```

## Notes

- `appDir` is resolved to an absolute path relative to the project root.
- Keeping the default `"app"` or the common `"src"` makes collaboration easier.
- After changing `appDir`, update the paths in `entry` to match.

## Related

- [entry](/config/entry), [manifest](/config/manifest): Paths and auto-load are relative to appDir.
