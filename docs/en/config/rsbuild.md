# rsbuild

`rsbuild` overrides or extends the Rsbuild config. It takes an object (deep-merged into the base) or a function (full control, with `helpers.merge`).

## Type and default

- **Type**: `RsbuildConfig | ((base: RsbuildConfig, helpers?: RsbuildConfigHelpers) => RsbuildConfig | Promise<RsbuildConfig>) | undefined`
- **Default**: omitted, so only the framework base config applies. Entry, HTML, output, and manifest writing are set by built-in plugins.

## Configuration forms

### Object form: deep merge

An object is deep-merged with the framework base. Use it to add or override fields.

```ts
// addfox.config.ts
import { defineConfig } from "addfox";

export default defineConfig({
  rsbuild: {
    source: {
      alias: {
        "@": "./app",
      },
    },
    output: {
      distPath: {
        root: "./dist",
      },
    },
  },
});
```

### Function form: full control

A function receives `(base, helpers)` and returns the final config:

- **base**: the config the framework generated
- **helpers.merge(base, overrides)**: deep-merges overrides into base and returns it

Use it when you need environment checks, async work, or complex conditions.

```ts
// addfox.config.ts
import { defineConfig } from "addfox";

export default defineConfig({
  rsbuild: (base, helpers) => {
    // Deep-merge instead of replacing the base config
    return helpers.merge(base, {
      source: {
        alias: {
          "@": "./app",
        },
      },
    });
  },
});
```

## Common settings

### Path aliases

```ts
export default defineConfig({
  rsbuild: {
    source: {
      alias: {
        "@": "./app",
        "@/components": "./app/components",
        "@/utils": "./app/utils",
      },
    },
  },
});
```

Then import through the alias:

```ts
import { Button } from "@/components/Button";
import { formatDate } from "@/utils/date";
```

### Global constants

```ts
export default defineConfig({
  rsbuild: {
    source: {
      define: {
        __VERSION__: JSON.stringify(process.env.npm_package_version),
        __DEV__: JSON.stringify(process.env.NODE_ENV === "development"),
      },
    },
  },
});
```

### CSS

```ts
export default defineConfig({
  rsbuild: {
    css: {
      modules: {
        localIdentName: "[local]--[hash:base64:5]",
      },
    },
  },
});
```

### Dev server

```ts
export default defineConfig({
  rsbuild: {
    server: {
      port: 3000,
    },
  },
});
```

## Full example

```ts
import { defineConfig } from "addfox";
import { pluginReact } from "@rsbuild/plugin-react";

export default defineConfig({
  plugins: [pluginReact()],
  rsbuild: {
    source: {
      alias: {
        "@": "./app",
      },
      define: {
        __VERSION__: JSON.stringify("1.0.0"),
      },
    },
    output: {
      polyfill: "usage",
    },
    performance: {
      chunkSplit: {
        strategy: "split-by-experience",
      },
    },
  },
});
```

## Notes

- An object is deep-merged into the base config.
- A function replaces the config entirely unless you merge, so handle the merge yourself.
- Prefer `helpers.merge` so the framework defaults survive.
- The framework sets `output.distPath`, `output.cleanDistPath`, `output.assetPrefix`, and entry output filenames. Overriding `output` wholesale can break manifest paths.

## Related

- [plugins](/config/plugins): Rsbuild plugin config.
- [Rsbuild config docs](https://rsbuild.dev/config/) and the [plugin list](https://rsbuild.dev/plugins/list).

## Related config

- [`plugins`](/config/plugins): framework plugin config.
- [`rsbuild`](/config/rsbuild): this config field.
- [`entry`](/config/entry), [`manifest`](/config/manifest): the framework-managed parts.
