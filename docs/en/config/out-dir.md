# outDir

`outDir` sets the build output directory name, under [outputRoot](/config/out-dir). The full path is `outputRoot/outDir`, which defaults to `.addfox/extension`.

## Type and default

- **Type**: `string | undefined`
- **Default**: `"extension"`
- **Full path**: `path.resolve(root, outputRoot, outDir)`

## Output path

The final path is made of two parts:

```
{outputRoot}/{outDir}/
```

- `outputRoot` is always `.addfox`
- `outDir` defaults to `"extension"` and can be changed

So the default is `.addfox/extension/`.

## Role

- Every entry output (JS, CSS, HTML) and the generated [manifest](/config/manifest) `manifest.json` go under this directory.
- `addfox dev` loads the extension from this path.
- When [zip](/config/zip) is enabled, `addfox build` writes `outDir.zip` (for example `extension.zip`) under outputRoot.

## Examples

### Default

```ts
export default defineConfig({
  // outDir default "extension" → output at .addfox/extension
});
```

### Custom name

```ts
export default defineConfig({
  outDir: "dist",
});
```

Output directory: `.addfox/dist/`

### Resulting layout

```
.addfox/
├── dist/                   # Build output (outDir: "dist")
│   ├── manifest.json
│   ├── background/
│   │   └── index.js
│   ├── content/
│   │   └── index.js
│   └── popup/
│       ├── index.html
│       └── index.js
└── cache/                  # Build cache
```

## Notes

- `outDir` only changes the directory name. Its parent `.addfox` is fixed.
- Manifest paths update automatically when you change `outDir`.
- During dev, this is also the directory the browser loads the extension from.

## Related

- [outputRoot](/config/out-dir), [zip](/config/zip).
- [Build output](/guide/output): what ends up in the directory.
