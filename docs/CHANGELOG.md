# addfox-docs

## 0.1.9

### Patch Changes

- feat: upgrade Rstack (Rsbuild 2.3.8, Rspack 2.3.6, Rslib 1.1.1, Rstest 0.12.6), terminal loading indicator, and dev/build performance optimizations

  - Upgrade Rstack toolchain to Rsbuild 2.3.8 (enabling Rspack 2.3.6 `experiments.newCache` by default), Rslib 1.1.1, and Rstest 0.12.6
  - Add terminal loading spinner (`@addfox/common`) integrated into dev first-compile, production build, and browser launch
  - Scope HMR `api.transform` to exact reload-manager entry paths in Rust so non-entry project files and `node_modules` skip N-API JS transform crossings
  - Track `addfox.config.*` in `buildCache.buildDependencies` and include private background env, `debug`, and `hotReload` in `cacheDigest`
  - Skip redundant `manifest.json` disk writes during dev rebuilds when content is unchanged

## 0.1.8

### Patch Changes

- fix(entry,launcher): restore page-entry chunk splitting and unblock dev launch

## 0.1.7

### Patch Changes

- feat: MV2 support, config-level test field, and leaner dev output

## 0.1.6

### Patch Changes

- chore: update cache and config

## 0.1.5

### Patch Changes

- feat: HTML entry discovery, HTML page HMR reload, and dev experience improvements

  - Add HTML entry parsing and discovery in `@addfox/core` (support `data-addfox-entry` script tags and HTML-first entries)
  - Reload extension HTML pages on template changes during dev (`@addfox/rsbuild-plugin-extension-entry`)
  - Improve HMR scope handling, browser cleanup on dev shutdown, and Chromium launcher reliability
  - Add `--port` CLI flag for Rsbuild dev server; log extension size after first dev compile
  - Gracefully shut down dev server, browser, and HMR sockets on SIGINT/SIGTERM
  - Upgrade Rsbuild/Rspack catalog to 2.1.1 and refresh create-addfox-app templates

## 0.1.5

### Patch Changes

- feat: HTML entry discovery, HTML page HMR reload, and dev experience improvements

  - Add HTML entry parsing and discovery in `@addfox/core` (support `data-addfox-entry` script tags and HTML-first entries)
  - Reload extension HTML pages on template changes during dev (`@addfox/rsbuild-plugin-extension-entry`)
  - Improve HMR scope handling, browser cleanup on dev shutdown, and Chromium launcher reliability
  - Add `--port` CLI flag for Rsbuild dev server; log extension size after first dev compile
  - Gracefully shut down dev server, browser, and HMR sockets on SIGINT/SIGTERM
  - Upgrade Rsbuild/Rspack catalog to 2.1.1 and refresh create-addfox-app templates

## 0.1.4

### Patch Changes

- fix: recover sourcemap of content/background

## 0.1.3

### Patch Changes

- chore: resolve latest addfox versions from npm registry to avoid pnpm lowest-direct resolution

## 0.1.2

### Patch Changes

- feat: add create arg

## 0.1.1

### Patch Changes

- fix: watchOptions.ignored .addfox dir

## 0.1.0

### Minor Changes

- refactor: update browser launcher

## 0.0.3-beta.17

### Patch Changes

- chore: update lib

## 0.0.3-beta.16

### Patch Changes

- chore: update libs version

## 0.0.3-beta.15

### Patch Changes

- fix: export the monitor file
- fix: fixed package.json files

## 0.0.3-beta.14

### Patch Changes

- chore: update manifest function

## 0.0.3-beta.13

### Patch Changes

- chore: update docs and plugins

## 0.0.3-beta.12

### Patch Changes

- feat: add agents.md for templates

## 0.0.3-beta.11

### Patch Changes

- docs: add es/ja/ko/ru i18n

## 0.0.3-beta.10

### Patch Changes

- chore: update locak file

## 0.0.3-beta.9

### Patch Changes

- chore:update docs

## 0.0.3-beta.8

### Patch Changes

- fix: fixed create-addfox-app template errors

## 0.0.3-beta.7

### Patch Changes

- update templates addfox version

## 0.0.3-beta.6

### Patch Changes

- update templates addfox version

## 0.0.3-beta.5

### Patch Changes

- chore: update templates

## 0.0.3-beta.4

### Patch Changes

- 21ee3c2: fixed hmr errors

## 0.0.3-beta.3

### Patch Changes

- update packages info

## 0.0.3-beta.2

### Patch Changes

- update core packages

## 0.0.3-beta.1

### Patch Changes

- Initial release of core and CLI packages

## 0.0.3-beta.0

### Patch Changes

- Initial release of core and CLI packages

## 0.0.2

### Patch Changes

- fix some errors
