# Rsbuild config

Addfox builds on [Rsbuild](https://rsbuild.dev/), and you can customize the build config however you need.

## Configure

Use the `rsbuild` field in `addfox.config.ts`:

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
      },
    },
  },
});
```

Then import through the alias:

```ts
import { Button } from "@/components/Button";
```

If you already declare aliases in `tsconfig.json`, Addfox picks them up. See [TypeScript](/guide/typescript).

### Global constants

```ts
export default defineConfig({
  rsbuild: {
    source: {
      define: {
        __VERSION__: JSON.stringify("1.0.0"),
        __DEV__: JSON.stringify(process.env.NODE_ENV === "development"),
      },
    },
  },
});
```

Use them directly in code:

```ts
console.log(__VERSION__, __DEV__);
```

### CSS

#### CSS Modules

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

#### Sass

```bash
pnpm add @rsbuild/plugin-sass -D
```

```ts
import { pluginSass } from "@rsbuild/plugin-sass";

export default defineConfig({
  plugins: [pluginSass()],
});
```

See [Sass integration](/guide/style-integration/sass).

#### Less

```bash
pnpm add @rsbuild/plugin-less -D
```

```ts
import { pluginLess } from "@rsbuild/plugin-less";

export default defineConfig({
  plugins: [pluginLess()],
});
```

See [Less integration](/guide/style-integration/less).

#### Tailwind CSS

See [Tailwind CSS integration](/guide/style-integration/tailwindcss).

### Build optimization

#### Code splitting

```ts
export default defineConfig({
  rsbuild: {
    performance: {
      chunkSplit: {
        strategy: "split-by-experience",
      },
    },
  },
});
```

#### Inlining assets

```ts
export default defineConfig({
  rsbuild: {
    output: {
      dataUriLimit: {
        image: 4096,
        svg: 4096,
      },
    },
  },
});
```

## Function form

Use a function when you need environment checks, async work, or full control:

```ts
export default defineConfig({
  rsbuild: (base, helpers) => {
    const isProd = process.env.NODE_ENV === "production";

    return helpers.merge(base, {
      output: {
        minify: isProd,
      },
    });
  },
});
```

`base` is the config the framework generated. `helpers.merge` deep-merges your overrides into it.

## Adding plugins

The `plugins` field in `rsbuild` is separate from the top-level [`plugins`](/config/plugins) field. Both end up in the Rsbuild pipeline; the top-level one is the usual place for framework plugins:

```ts
import { pluginReact } from "@rsbuild/plugin-react";

export default defineConfig({
  plugins: [pluginReact()],
  rsbuild: {
    plugins: [someRsbuildPlugin()],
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

- An object is deep-merged into the framework defaults.
- A function must handle the merge itself; use `helpers.merge` unless you mean to replace the config.
- The framework owns `output.distPath`, `output.cleanDistPath`, `output.assetPrefix`, and entry output filenames. Overriding `output` wholesale can break manifest paths.

## Related

- [Rsbuild config docs](https://rsbuild.dev/config/)
- [Rsbuild plugin list](https://rsbuild.dev/plugins/list)
- [`rsbuild` config field](/config/rsbuild)
- [`plugins` config field](/config/plugins)

## Related config

- [`plugins`](/config/plugins): framework plugin config.
- [`rsbuild`](/config/rsbuild): the config field itself.
