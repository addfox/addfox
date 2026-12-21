---
title: CLI
---

# CLI

This page lists the `addfox` commands and options.

## Basic usage

```bash
addfox <command> [options]
```

## Configure scripts in package.json

```json
{
  "scripts": {
    "dev": "addfox dev",
    "dev:firefox": "addfox dev -b firefox",
    "build": "addfox build",
    "build:chrome": "addfox build -b chrome",
    "test": "addfox test"
  }
}
```

## Commands

| Command | Description |
|---------|-------------|
| `dev` | Start development mode with hot reload. |
| `build` | Build for production. |
| `test` | Run tests; arguments are passed through to rstest. |
| `logs` | Query dev session logs (`--json`, `--follow`, `--all`, `--level`, `--context`, `--limit`). |
| `mcp init` | Write or refresh `.mcp.json` with the local MCP endpoint (reads `.addfox/session.json` when running). |

> `addfox test` reads its config from `rstest.config.*` or the [`test`](/config/test) field in `addfox.config`. When both exist, `rstest.config.*` wins.

## Common options

| Option | Built-in default | `addfox.config` field | Description |
|--------|------------------|-----------------------|-------------|
| `-b, --browser <browser>` | `chromium` | No direct field (affects target and launch) | Browser to target and launch. See [supported browsers](#supported-browsers) below. |
| `--port <port>` | `3000` | No direct field | Rsbuild dev server port. Only applies to `dev`. |
| `--keep-browser-profile` | `false` | `keepBrowserProfile` | Keep the browser profile between launches. By default each launch uses a fresh profile. |
| `--no-keep-browser-profile` | `false` (this run only) | `keepBrowserProfile` | Use a fresh browser profile for this run. |
| `-r, --report` | `false` | `report` | Enable the Rsdoctor build report. |
| `--no-open` | `false` (auto-open is the default) | No direct field | Don't open the browser after building or starting dev. |
| `--debug` | `false` (on with `--mcp`) | `debug` | Print structured AI-ready error blocks in dev and write `.addfox/error.md`. Runtime events are always recorded in dev. |
| `--mcp` / `--no-mcp` | `false` | [`experiments.mcp`](/config/experiments) | Start the local MCP server on port `23334` by default. Enables verbose errors unless `debug: false` is set. |
| `--mcp-port <port>` | `23334` | [`experiments.mcp.port`](/config/experiments) | Port for the local MCP server. Implies `--mcp`. |
| `--cdp` / `--no-cdp` | on with `--mcp` | [`experiments.cdp`](/config/experiments) | Expose a local debugging port for Chromium launched by Addfox, starting at `19222`. Firefox uses RDP. |
| `--cdp-port <port>` | `19222` | [`experiments.cdp.port`](/config/experiments) | Preferred loopback CDP port (auto-increments if busy). Implies `--cdp`. |
| `--headless` / `--no-headless` | `false` | [`experiments.headless`](/config/experiments) | Launch Chromium or Firefox without a window. `--no-open` skips browser launch. |
| `--help` | - | - | Print help. |
| `--version` | - | - | Print the version. |

> `-c, --cache` and `--no-cache` are deprecated aliases of `--keep-browser-profile` / `--no-keep-browser-profile`. They still work, but print a deprecation warning.

## Supported browsers

`-b, --browser` accepts:

| Browser | Description |
|---------|-------------|
| `chromium` | Chromium (default) |
| `chrome` | Google Chrome |
| `edge` | Microsoft Edge |
| `brave` | Brave Browser |
| `vivaldi` | Vivaldi |
| `opera` | Opera |
| `santa` | Santa Browser |
| `arc` | Arc Browser |
| `yandex` | Yandex Browser |
| `browseros` | BrowserOS |
| `custom` | Custom browser (needs `browser.custom` in config) |
| `firefox` | Mozilla Firefox |

## Examples

```bash
# Development (Chromium)
addfox dev -b chromium

# Development on a custom port
addfox dev --port 3100 -b edge

# Development (Firefox) with verbose error blocks and .addfox/error.md
addfox dev -b firefox --debug

# Development with the local MCP server, CDP endpoint, and headless Chromium
addfox dev --mcp --headless

# Read dev session logs (works with plain `addfox dev` too)
addfox logs --json --limit 50

# Write or refresh .mcp.json for the local MCP server
addfox mcp init

# Production build
addfox build -b chrome

# Build without opening a browser
addfox build -b chrome --no-open

# Build with a report
addfox build -r
```

## Entry paths and HTML templates

An entry path can point to a **script** (`.ts/.tsx/.js/.jsx`) or an **HTML template** (`.html`).

- **Script path**: the framework builds from that script and generates HTML for entries that need a page.
- **HTML path**: you can write the path as `popup/index.html`, but you still have to point the framework at the real entry script. Do one of these:
  - add `data-addfox-entry` to a `<script type="module">` tag in the HTML, or
  - put a sibling script (`index.ts` / `index.tsx`) next to the HTML and let the framework resolve it.

See [Config-based Entry](/guide/entry/config-based) for examples.

## Notes

- `--debug` mostly affects `dev`.
- Dev sessions write `.addfox/session.json` (including a random `sessionToken` used to authenticate local control frames) and `.addfox/logs.ndjson` (5 MB rotation).
- Interactive shortcuts (`r` to reload, `o` to reopen) require a TTY; in non-TTY/CI environments they are skipped so stdin EOF never terminates the dev server.
- Each launch uses a fresh profile by default. To keep login state, pass `--keep-browser-profile`, or set `keepBrowserProfile: true` in the config file. `browser.<name>.keepBrowserProfile` overrides it per browser.
- `-b/--browser` has no config field; it's a per-command choice.

## Terminal output and loading indicator

Addfox shows a spinner in the terminal during the first dev compile, during production builds, and while the browser launches. It turns off automatically in non-TTY environments, under CI (`CI=true`), or when verbose logging is on:

```bash
ADDFOX_VERBOSE=1 addfox dev
ADDFOX_VERBOSE=1 addfox build
```
