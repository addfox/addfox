# @addfox/cli

## 0.2.11

### Patch Changes

- Updated dependencies
  - @addfox/rsbuild-plugin-extension-monitor@0.2.10

## 0.2.10

### Patch Changes

- Keep generated agent instructions aligned with the official Addfox Skills and MCP tools. Expose the session event cursor, reject unknown reload commands, and configure `.mcp.json` using the active session. Avoid competing reload manager connections on startup.
- Align the dev server and HMR client hosts to prevent first-load WebSocket failures (#44). Probe the resolved server address when choosing a port.
- Support launching Ego with `addfox dev -b ego`.
- Add experimental project defaults for MCP, CDP and headless browser launches under `experiments` in `addfox.config.ts`. CLI flags take precedence, including the new `--no-mcp` and `--no-headless` switches. These dev-only options may change or be removed in future releases.
- Add a unified AI-native dev runtime and closed-loop debugging workflow. Dev builds now always enable a single bounded runtime event pipeline (console, uncaught errors, and failed network requests with `seq`/`buildId`, 100 ms deduplication, and 5 MB NDJSON rotation) and a token-authenticated loopback control WebSocket, shared equally by human developers and agents without a separate agent mode. Includes dynamic port fallback, `.addfox/session.json` (with `0600` session token), a loopback CDP endpoint plus `--headless` mode with non-TTY stdin protection, five redesigned MCP tools (`get_session`, `query_events`, `inspect_extension`, `control_extension`, `query_extension_docs`) with legacy aliases, `addfox logs --json`, and `addfox mcp init` for `.mcp.json` configuration.
- feat: upgrade Rstack (Rsbuild 2.3.8, Rspack 2.3.6, Rslib 1.1.1, Rstest 0.12.6), terminal loading indicator, and dev/build performance optimizations

  - Upgrade Rstack toolchain to Rsbuild 2.3.8 (enabling Rspack 2.3.6 `experiments.newCache` by default), Rslib 1.1.1, and Rstest 0.12.6
  - Add terminal loading spinner (`@addfox/common`) integrated into dev first-compile, production build, and browser launch
  - Scope HMR `api.transform` to exact reload-manager entry paths in Rust so non-entry project files and `node_modules` skip N-API JS transform crossings
  - Track `addfox.config.*` in `buildCache.buildDependencies` and include private background env, `debug`, and `hotReload` in `cacheDigest`
  - Skip redundant `manifest.json` disk writes during dev rebuilds when content is unchanged

- Suppress the noisy `browserslist` outdated `caniuse-lite` warning by default during `addfox` CLI runs (unless `BROWSERSLIST_IGNORE_OLD_DATA` is explicitly set by the user), keeping dev/build terminal output focused on extension code.
- Extract the local Streamable HTTP MCP server and Chrome/MDN extension docs lookup into the standalone `@addfox/mcp` package so MCP tools can be versioned independently of the build pipeline.
- Updated dependencies
  - @addfox/mcp@0.1.1
  - @addfox/rsbuild-plugin-extension-hmr@0.2.9
  - @addfox/rsbuild-plugin-extension-manifest@0.2.9
  - create-addfox-app@0.2.9
  - @addfox/core@0.2.9
  - @addfox/common@0.2.7
  - @addfox/rsbuild-plugin-extension-monitor@0.2.9
  - @addfox/rsbuild-plugin-extension-entry@0.2.10
  - @addfox/rsbuild-plugin-vue@0.2.7
  - @addfox/pkg-manager@0.2.6

## 0.2.9

### Patch Changes

- Updated dependencies
  - @addfox/rsbuild-plugin-extension-hmr@0.2.8
  - create-addfox-app@0.2.8
  - @addfox/core@0.2.8
  - @addfox/rsbuild-plugin-extension-entry@0.2.9
  - @addfox/rsbuild-plugin-extension-manifest@0.2.8
  - @addfox/rsbuild-plugin-extension-monitor@0.2.8

## 0.2.8

### Patch Changes

- feat: MV2 support, config-level test field, and leaner dev output
- Updated dependencies
  - @addfox/rsbuild-plugin-extension-manifest@0.2.7
  - @addfox/rsbuild-plugin-extension-monitor@0.2.7
  - @addfox/rsbuild-plugin-extension-entry@0.2.8
  - @addfox/rsbuild-plugin-extension-hmr@0.2.7
  - @addfox/rsbuild-plugin-vue@0.2.6
  - create-addfox-app@0.2.7
  - @addfox/common@0.2.6
  - @addfox/core@0.2.7

## 0.2.7

### Patch Changes

- chore: update cache and config
- Updated dependencies
  - @addfox/rsbuild-plugin-extension-hmr@0.2.6
  - create-addfox-app@0.2.6
  - @addfox/core@0.2.6
  - @addfox/rsbuild-plugin-extension-entry@0.2.7
  - @addfox/rsbuild-plugin-extension-manifest@0.2.6
  - @addfox/rsbuild-plugin-extension-monitor@0.2.6

## 0.2.6

### Patch Changes

- Updated dependencies [475ef2f]
- Updated dependencies
  - @addfox/rsbuild-plugin-extension-entry@0.2.6

## 0.2.5

### Patch Changes

- feat: HTML entry discovery, HTML page HMR reload, and dev experience improvements

  - Add HTML entry parsing and discovery in `@addfox/core` (support `data-addfox-entry` script tags and HTML-first entries)
  - Reload extension HTML pages on template changes during dev (`@addfox/rsbuild-plugin-extension-entry`)
  - Improve HMR scope handling, browser cleanup on dev shutdown, and Chromium launcher reliability
  - Add `--port` CLI flag for Rsbuild dev server; log extension size after first dev compile
  - Gracefully shut down dev server, browser, and HMR sockets on SIGINT/SIGTERM
  - Upgrade Rsbuild/Rspack catalog to 2.1.1 and refresh create-addfox-app templates

- Updated dependencies
  - @addfox/common@0.2.5
  - @addfox/core@0.2.5
  - @addfox/pkg-manager@0.2.5
  - @addfox/rsbuild-plugin-extension-entry@0.2.5
  - @addfox/rsbuild-plugin-extension-hmr@0.2.5
  - @addfox/rsbuild-plugin-extension-manifest@0.2.5
  - @addfox/rsbuild-plugin-extension-monitor@0.2.5
  - @addfox/rsbuild-plugin-vue@0.2.5
  - create-addfox-app@0.2.5

## 0.2.4

### Patch Changes

- fix: recover sourcemap of content/background
- Updated dependencies
  - @addfox/rsbuild-plugin-extension-manifest@0.2.4
  - @addfox/rsbuild-plugin-extension-monitor@0.2.4
  - @addfox/rsbuild-plugin-extension-entry@0.2.4
  - @addfox/rsbuild-plugin-extension-hmr@0.2.4
  - @addfox/rsbuild-plugin-vue@0.2.4
  - create-addfox-app@0.2.4
  - @addfox/pkg-manager@0.2.4
  - @addfox/common@0.2.4
  - @addfox/core@0.2.4

## 0.2.3

### Patch Changes

- chore: resolve latest addfox versions from npm registry to avoid pnpm lowest-direct resolution
- Updated dependencies
  - @addfox/rsbuild-plugin-extension-manifest@0.2.3
  - @addfox/rsbuild-plugin-extension-monitor@0.2.3
  - @addfox/rsbuild-plugin-extension-entry@0.2.3
  - @addfox/rsbuild-plugin-extension-hmr@0.2.3
  - @addfox/rsbuild-plugin-vue@0.2.3
  - create-addfox-app@0.2.3
  - @addfox/pkg-manager@0.2.3
  - @addfox/common@0.2.3
  - @addfox/core@0.2.3

## 0.2.2

### Patch Changes

- feat: add `create` subcommand routing to `create-addfox-app`
- feat: update help text to include `create [project-name]`
- deps: add `create-addfox-app` as dependency
- test: add `create` command rejection test in cliParser
- Updated dependencies
  - @addfox/rsbuild-plugin-extension-manifest@0.2.2
  - @addfox/rsbuild-plugin-extension-monitor@0.2.2
  - @addfox/rsbuild-plugin-extension-entry@0.2.2
  - @addfox/rsbuild-plugin-extension-hmr@0.2.2
  - @addfox/rsbuild-plugin-vue@0.2.2
  - create-addfox-app@0.2.2
  - @addfox/pkg-manager@0.2.2
  - @addfox/common@0.2.2
  - @addfox/core@0.2.2

## 0.2.1

### Patch Changes

- fix: watchOptions.ignored .addfox dir
- Updated dependencies
  - @addfox/rsbuild-plugin-extension-manifest@0.2.1
  - @addfox/rsbuild-plugin-extension-monitor@0.2.1
  - @addfox/rsbuild-plugin-extension-entry@0.2.1
  - @addfox/rsbuild-plugin-extension-hmr@0.2.1
  - @addfox/rsbuild-plugin-vue@0.2.1
  - @addfox/pkg-manager@0.2.1
  - @addfox/common@0.2.1
  - @addfox/core@0.2.1

## 0.2.0

### Minor Changes

- refactor: update browser launcher

### Patch Changes

- Updated dependencies
  - @addfox/rsbuild-plugin-extension-manifest@0.2.0
  - @addfox/rsbuild-plugin-extension-monitor@0.2.0
  - @addfox/rsbuild-plugin-extension-entry@0.2.0
  - @addfox/rsbuild-plugin-extension-hmr@0.2.0
  - @addfox/core@0.2.0
  - @addfox/common@0.2.0
  - @addfox/pkg-manager@0.2.0
  - @addfox/rsbuild-plugin-vue@0.2.0

## 0.1.1-beta.16

### Patch Changes

- chore: update lib
- Updated dependencies
  - @addfox/rsbuild-plugin-extension-manifest@0.1.1-beta.14
  - @addfox/rsbuild-plugin-extension-monitor@0.1.1-beta.14
  - @addfox/rsbuild-plugin-extension-entry@0.1.1-beta.15
  - @addfox/rsbuild-plugin-extension-hmr@0.1.1-beta.14
  - @addfox/rsbuild-plugin-vue@0.1.1-beta.12
  - @addfox/pkg-manager@0.1.1-beta.12
  - @addfox/common@0.1.1-beta.14
  - @addfox/core@0.1.1-beta.14

## 0.1.1-beta.15

### Patch Changes

- chore: update libs version
- Updated dependencies
  - @addfox/rsbuild-plugin-extension-manifest@0.1.1-beta.13
  - @addfox/rsbuild-plugin-extension-monitor@0.1.1-beta.13
  - @addfox/rsbuild-plugin-extension-entry@0.1.1-beta.14
  - @addfox/rsbuild-plugin-extension-hmr@0.1.1-beta.13
  - @addfox/rsbuild-plugin-vue@0.1.1-beta.11
  - @addfox/pkg-manager@0.1.1-beta.11
  - @addfox/common@0.1.1-beta.13
  - @addfox/core@0.1.1-beta.13

## 0.1.1-beta.14

### Patch Changes

- fix: export the monitor file
- fix: fixed package.json files
- Updated dependencies
- Updated dependencies
  - @addfox/rsbuild-plugin-extension-manifest@0.1.1-beta.12
  - @addfox/rsbuild-plugin-extension-monitor@0.1.1-beta.12
  - @addfox/rsbuild-plugin-extension-entry@0.1.1-beta.13
  - @addfox/rsbuild-plugin-extension-hmr@0.1.1-beta.12
  - @addfox/rsbuild-plugin-vue@0.1.1-beta.10
  - @addfox/pkg-manager@0.1.1-beta.10
  - @addfox/common@0.1.1-beta.12
  - @addfox/core@0.1.1-beta.12

## 0.1.1-beta.13

### Patch Changes

- chore: update manifest function
- Updated dependencies
  - @addfox/rsbuild-plugin-extension-manifest@0.1.1-beta.11
  - @addfox/rsbuild-plugin-extension-monitor@0.1.1-beta.11
  - @addfox/rsbuild-plugin-extension-entry@0.1.1-beta.12
  - @addfox/rsbuild-plugin-extension-hmr@0.1.1-beta.11
  - @addfox/rsbuild-plugin-vue@0.1.1-beta.9
  - @addfox/common@0.1.1-beta.11
  - @addfox/core@0.1.1-beta.11

## 0.1.1-beta.12

### Patch Changes

- chore: update docs and plugins
- Updated dependencies
  - @addfox/rsbuild-plugin-extension-manifest@0.1.1-beta.10
  - @addfox/rsbuild-plugin-extension-monitor@0.1.1-beta.10
  - @addfox/rsbuild-plugin-extension-entry@0.1.1-beta.11
  - @addfox/rsbuild-plugin-extension-hmr@0.1.1-beta.10
  - @addfox/common@0.1.1-beta.10
  - @addfox/core@0.1.1-beta.10

## 0.1.1-beta.11

### Patch Changes

- perf: Optimize processes and improve startup speed
- Updated dependencies
  - @addfox/rsbuild-plugin-extension-hmr@0.1.1-beta.9
  - @addfox/common@0.1.1-beta.9
  - @addfox/core@0.1.1-beta.9
  - @addfox/rsbuild-plugin-extension-monitor@0.1.1-beta.9
  - @addfox/rsbuild-plugin-extension-entry@0.1.1-beta.10
  - @addfox/rsbuild-plugin-extension-manifest@0.1.1-beta.9

## 0.1.1-beta.10

### Patch Changes

- feat: add agents.md for templates
- Updated dependencies
  - @addfox/common@0.1.1-beta.8
  - @addfox/core@0.1.1-beta.8
  - @addfox/pkg-manager@0.1.1-beta.9
  - @addfox/rsbuild-plugin-extension-entry@0.1.1-beta.9
  - @addfox/rsbuild-plugin-extension-hmr@0.1.1-beta.8
  - @addfox/rsbuild-plugin-extension-manifest@0.1.1-beta.8
  - @addfox/rsbuild-plugin-extension-monitor@0.1.1-beta.8
  - @addfox/rsbuild-plugin-vue@0.1.1-beta.8

## 0.1.1-beta.9

### Patch Changes

- fix: fixed rsdoctor-plugin detected error
- Updated dependencies
  - @addfox/pkg-manager@0.1.1-beta.8

## 0.1.1-beta.8

### Patch Changes

- update templates addfox version
- Updated dependencies
  - @addfox/common@0.1.1-beta.7
  - @addfox/core@0.1.1-beta.7
  - @addfox/pkg-manager@0.1.1-beta.7
  - @addfox/rsbuild-plugin-extension-entry@0.1.1-beta.8
  - @addfox/rsbuild-plugin-extension-hmr@0.1.1-beta.7
  - @addfox/rsbuild-plugin-extension-manifest@0.1.1-beta.7
  - @addfox/rsbuild-plugin-extension-monitor@0.1.1-beta.7
  - @addfox/rsbuild-plugin-vue@0.1.1-beta.7

## 0.1.1-beta.7

### Patch Changes

- update templates addfox version
- Updated dependencies
  - @addfox/common@0.1.1-beta.6
  - @addfox/core@0.1.1-beta.6
  - @addfox/pkg-manager@0.1.1-beta.6
  - @addfox/rsbuild-plugin-extension-entry@0.1.1-beta.7
  - @addfox/rsbuild-plugin-extension-hmr@0.1.1-beta.6
  - @addfox/rsbuild-plugin-extension-manifest@0.1.1-beta.6
  - @addfox/rsbuild-plugin-extension-monitor@0.1.1-beta.6
  - @addfox/rsbuild-plugin-vue@0.1.1-beta.6

## 0.1.1-beta.6

### Patch Changes

- chore: update templates
- Updated dependencies
  - @addfox/rsbuild-plugin-extension-manifest@0.1.1-beta.5
  - @addfox/rsbuild-plugin-extension-monitor@0.1.1-beta.5
  - @addfox/rsbuild-plugin-extension-entry@0.1.1-beta.6
  - @addfox/rsbuild-plugin-extension-hmr@0.1.1-beta.5
  - @addfox/rsbuild-plugin-vue@0.1.1-beta.5
  - @addfox/pkg-manager@0.1.1-beta.5
  - @addfox/common@0.1.1-beta.5
  - @addfox/core@0.1.1-beta.5

## 0.1.1-beta.5

### Patch Changes

- 21ee3c2: fixed hmr errors
- Updated dependencies [21ee3c2]
  - @addfox/common@0.1.1-beta.4
  - @addfox/core@0.1.1-beta.4
  - @addfox/pkg-manager@0.1.1-beta.4
  - @addfox/rsbuild-plugin-extension-entry@0.1.1-beta.5
  - @addfox/rsbuild-plugin-extension-hmr@0.1.1-beta.4
  - @addfox/rsbuild-plugin-extension-manifest@0.1.1-beta.4
  - @addfox/rsbuild-plugin-extension-monitor@0.1.1-beta.4
  - @addfox/rsbuild-plugin-vue@0.1.1-beta.4

## 0.1.1-beta.4

### Patch Changes

- Updated dependencies
  - @addfox/rsbuild-plugin-extension-entry@0.1.1-beta.4

## 0.1.1-beta.3

### Patch Changes

- update packages info
- Updated dependencies
  - @addfox/common@0.1.1-beta.3
  - @addfox/core@0.1.1-beta.3
  - @addfox/pkg-manager@0.1.1-beta.3
  - @addfox/rsbuild-plugin-extension-entry@0.1.1-beta.3
  - @addfox/rsbuild-plugin-extension-hmr@0.1.1-beta.3
  - @addfox/rsbuild-plugin-extension-manifest@0.1.1-beta.3
  - @addfox/rsbuild-plugin-extension-monitor@0.1.1-beta.3
  - @addfox/rsbuild-plugin-vue@0.1.1-beta.3

## 0.1.1-beta.2

### Patch Changes

- update core packages
- Updated dependencies
  - @addfox/rsbuild-plugin-extension-manifest@0.1.1-beta.2
  - @addfox/rsbuild-plugin-extension-monitor@0.1.1-beta.2
  - @addfox/rsbuild-plugin-extension-entry@0.1.1-beta.2
  - @addfox/rsbuild-plugin-extension-hmr@0.1.1-beta.2
  - @addfox/rsbuild-plugin-vue@0.1.1-beta.2
  - @addfox/pkg-manager@0.1.1-beta.2
  - @addfox/common@0.1.1-beta.2
  - @addfox/core@0.1.1-beta.2

## 0.1.1-beta.1

### Patch Changes

- Initial release of core and CLI packages
- Updated dependencies
  - @addfox/common@0.1.1-beta.1
  - @addfox/core@0.1.1-beta.1
  - @addfox/pkg-manager@0.1.1-beta.1
  - @addfox/rsbuild-plugin-extension-entry@0.1.1-beta.1
  - @addfox/rsbuild-plugin-extension-hmr@0.1.1-beta.1
  - @addfox/rsbuild-plugin-extension-manifest@0.1.1-beta.1
  - @addfox/rsbuild-plugin-extension-monitor@0.1.1-beta.1
  - @addfox/rsbuild-plugin-vue@0.1.1-beta.1

## 0.1.1-beta.0

### Patch Changes

- Initial release of core and CLI packages
- Updated dependencies
  - @addfox/rsbuild-plugin-extension-manifest@0.1.1-beta.0
  - @addfox/rsbuild-plugin-extension-monitor@0.1.1-beta.0
  - @addfox/rsbuild-plugin-extension-entry@0.1.1-beta.0
  - @addfox/rsbuild-plugin-extension-hmr@0.1.1-beta.0
  - @addfox/rsbuild-plugin-vue@0.1.1-beta.0
  - @addfox/pkg-manager@0.1.1-beta.0
  - @addfox/common@0.1.1-beta.0
  - @addfox/core@0.1.1-beta.0

## 0.1.0

### Patch Changes

- fix some errors
- Updated dependencies
  - @addfox/rsbuild-plugin-extension-manifest@0.1.0
  - @addfox/rsbuild-plugin-extension-monitor@0.1.0
  - @addfox/rsbuild-plugin-extension-entry@0.1.0
  - @addfox/rsbuild-plugin-extension-hmr@0.1.0
  - @addfox/rsbuild-plugin-vue@0.1.0
  - @addfox/pkg-manager@0.1.0
  - @addfox/common@0.1.0
  - @addfox/core@0.1.0
