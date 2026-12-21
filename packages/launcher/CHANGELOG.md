# @addfox/launcher

## 0.2.9

### Patch Changes

- Support Ego and Ego Lite browser discovery on Windows, macOS, and Linux and custom executable paths.

- Add a unified AI-native dev runtime and closed-loop debugging workflow. Dev builds now always enable a single bounded runtime event pipeline (console, uncaught errors, and failed network requests with `seq`/`buildId`, 100 ms deduplication, and 5 MB NDJSON rotation) and a token-authenticated loopback control WebSocket, shared equally by human developers and agents without a separate agent mode. Includes dynamic port fallback, `.addfox/session.json` (with `0600` session token), a loopback CDP endpoint plus `--headless` mode with non-TTY stdin protection, five redesigned MCP tools (`get_session`, `query_events`, `inspect_extension`, `control_extension`, `query_extension_docs`) with legacy aliases, `addfox logs --json`, and `addfox mcp init` for `.mcp.json` configuration.

## 0.2.8

### Patch Changes

- fix(entry,launcher): restore page-entry chunk splitting and unblock dev launch

## 0.2.7

### Patch Changes

- feat: MV2 support, config-level test field, and leaner dev output

## 0.2.6

### Patch Changes

- chore: update cache and config

## 0.2.5

### Patch Changes

- feat: HTML entry discovery, HTML page HMR reload, and dev experience improvements

  - Add HTML entry parsing and discovery in `@addfox/core` (support `data-addfox-entry` script tags and HTML-first entries)
  - Reload extension HTML pages on template changes during dev (`@addfox/rsbuild-plugin-extension-entry`)
  - Improve HMR scope handling, browser cleanup on dev shutdown, and Chromium launcher reliability
  - Add `--port` CLI flag for Rsbuild dev server; log extension size after first dev compile
  - Gracefully shut down dev server, browser, and HMR sockets on SIGINT/SIGTERM
  - Upgrade Rsbuild/Rspack catalog to 2.1.1 and refresh create-addfox-app templates

## 0.2.4

### Patch Changes

- fix: recover sourcemap of content/background

## 0.2.3

### Patch Changes

- chore: resolve latest addfox versions from npm registry to avoid pnpm lowest-direct resolution

## 0.2.2

### Patch Changes

- feat: add create arg

## 0.2.1

### Patch Changes

- fix: watchOptions.ignored .addfox dir

## 0.2.0

### Minor Changes

- refactor: update browser launcher
