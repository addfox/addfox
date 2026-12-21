# Build report (Rsdoctor)

`report` enables an **Rsdoctor** build analysis report. The report is written under `outputRoot/report` (default `.addfox/report`), separate from the dist output.

## Type and default

- **Type**: `boolean | RsdoctorReportOptions`
- **Default**: `false`

## Usage

```ts
// addfox.config.ts
import { defineConfig } from "addfox";

export default defineConfig({
  report: true,  // enable the Rsdoctor report
});
```

## Configuration forms

### Boolean

```ts
export default defineConfig({
  report: true,   // enable
  // report: false, // disable (the default)
});
```

### Object form

Pass Rsdoctor options directly:

```ts
export default defineConfig({
  report: {
    mode: "normal",
    port: 9988,
    disableClientServer: false,
  },
});
```

## Rsdoctor options

| Option | Type | Description |
|--------|------|-------------|
| `mode` | `"brief" \| "normal" \| "lite"` | Report mode |
| `port` | `number` | Report server port |
| `disableClientServer` | `boolean` | Disable the client/server mode |
| `output` | `object` | Output options |

See the [Rsdoctor docs](https://rsdoctor.rs/config/options/options) for the rest.

## Enabling from the CLI

```bash
addfox build -r
addfox dev -r
# or
addfox dev --report
```

A CLI flag overrides the `report` value in config for that run.

## Report contents

- **Path**: `path.resolve(root, outputRoot, "report")`, so `.addfox/report` by default
- **Content**: the Rsdoctor report from `@rsdoctor/rspack-plugin`. Open the generated `index.html` in a browser to inspect compilation and bundle details.

Once enabled, the report page opens automatically after a build and covers:

- build phase timing
- module dependencies
- bundle size
- duplicated dependencies
- compilation warnings and errors

## Notes

- The report adds build time.
- Turn it on when you are looking into a build problem, not permanently.
- Production builds can use it too.

## Known limitation: Bundle Size tab

With multi-entry extension builds (popup, options, content, background, and so on), the Rsdoctor **Bundle Size** tab may crash with:

```
TypeError: Cannot destructure property 'size' of 'en.find(...)' as it is undefined.
```

This comes from the Rsdoctor client when some chunk does not have a matching size entry in the report data. It is an upstream/client bug, not addfox code.

**Workarounds:**

- Use the other tabs (Overview, Modules, Compilation) instead.
- Try upgrading `@rsdoctor/rspack-plugin` / `@rsdoctor/core`.
- If it persists, open an issue at [web-infra-dev/rsdoctor](https://github.com/web-infra-dev/rsdoctor).

## Related

- [outputRoot](/config/out-dir), [outDir](/config/out-dir): dist output paths.
- [Rsdoctor official docs](https://rsdoctor.rs/)
