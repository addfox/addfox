# zip

`zip` controls whether `addfox build` packs the output directory into a zip file, for example for store upload or distribution. It only affects **build**; **dev** never produces a zip.

## Type and default

- **Type**: `boolean | undefined`
- **Default**: `true` (a zip is produced)

## Behavior

- **`true` or omitted**: after the build, `outDir.zip` is written under [outputRoot](/config/out-dir), containing everything in [outDir](/config/out-dir).
- **`false`**: only the directory is written, no zip.

```ts
// addfox.config.ts
import { defineConfig } from "addfox";

export default defineConfig({
  zip: true,    // pack after build
  // zip: false, // skip packing
});
```

## Output location

```
{outputRoot}/{outDir}.zip
```

By default that is `.addfox/extension.zip`.

## Examples

### Default (zip on)

```ts
export default defineConfig({
  zip: true,
});
```

Leaving the field out does the same thing.

### Disable zip

```ts
export default defineConfig({
  zip: false,
});
```

## What goes into the zip

Everything in the build output:

- `manifest.json`
- every entry script and page
- static assets from `public/`

## What it's for

- uploading to Chrome Web Store
- uploading to Firefox Add-ons
- distribution and backups

## Related

- [outDir](/config/out-dir), [outputRoot](/config/out-dir).
- [Zip packaging](/guide/zip): the full walkthrough.
