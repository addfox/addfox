# Cache

Addfox creates a `.addfox/cache` directory in your project to speed up development.

## What is stored in `.addfox/cache`

- **`cache/build/`**: Rspack's persistent build cache, on by default through `experiments.newCache` (Rsbuild 2.3+). It caches module builds, code generation, devtool source maps, loaders, and minification, writes to disk without blocking, and invalidates itself when `addfox.config.*` changes. Configure it with [`buildCache`](/config/cache).
- **`cache/browser-profile/`**: Chromium user-data (profile) directories. Each `addfox dev` run starts from a fresh profile by default. The profile is kept between runs only when you enable [`keepBrowserProfile`](/config/cache) (top-level config, per-browser override, or the `--keep-browser-profile` flag).

Which files land here differs a little by platform and mode. The goal is the same: skip repeated cold starts.

## Why it matters

- **Faster rebuilds**: the persistent build cache skips modules that didn't change.
- **Optional profile persistence**: with `keepBrowserProfile` on, the installed extension, its settings, and login sessions survive across `addfox dev` runs.

## When to clear cache

Clear `.addfox/cache` if you see:

- Unexpected browser profile behavior
- Extension load state inconsistencies
- Need for a clean-slate debugging environment

You can safely delete the directory; Addfox recreates it on next run.

## Related Configuration

- [`keepBrowserProfile` / `buildCache`](/config/cache) - Cache configuration
