
title: MCP Server
---

# Local MCP Server (`--mcp`)

:::warning Experimental features
Future releases may rename or remove these options or change their defaults and behavior. Check the changelog before upgrading. [experiments.mcp](/config/experiments)
:::

Addfox includes a built-in **Streamable HTTP MCP server** for `addfox dev`, allowing AI coding agents (Claude Code, Cursor, Windsurf, Antigravity, etc.) to inspect live build status, read cross-context runtime errors, inspect resolved manifest/entries, and trigger extension reloads directly.

The MCP server and official docs lookup live in the standalone **`@addfox/mcp`** package (integrated with `@addfox/cli` from `addfox >= 0.2.10`). Keeping it separate lets MCP tools evolve on their own release cadence without coupling to Rsbuild build plugins, and lets custom tooling reuse `startAddfoxMcpServer` / `queryOfficialExtensionDocs` programmatically.

## When to Use MCP

- **Use MCP**: integrating or verifying `chrome.*` / `browser.*` APIs and manifest permissions (`query_extension_docs` + `inspect_extension`), debugging runtime crashes/blank popups/messaging failures (`query_events` + `control_extension`), and verifying live compile state plus zero runtime errors after a fix.
- **Skip MCP**: pure CSS/UI styling tweaks, type-only/comment/doc edits, production builds (`addfox build`), unit tests (`addfox test`), store publishing audits, or static security reviews. On Addfox `< 0.2.10`, upgrade Addfox or fall back to `addfox dev --debug` with `.addfox/error.md` and `.addfox/meta.md`.

## Start MCP Server

```bash
# Start dev server + local MCP server on http://127.0.0.1:23334/mcp (auto-increments if busy)
addfox dev --mcp

# Headless mode for CI / agents, with a custom MCP port
addfox dev --mcp --headless --mcp-port 24000
```

- Binds strictly to loopback (`127.0.0.1`).
- Plain `addfox dev` already records runtime events to `.addfox/logs.ndjson` (5 MB rotation, in-memory buffer capped at **500 events and 1 MB**). `--mcp` starts the MCP endpoint on top of the same event bus and turns on `debug` output unless `debug: false` is set.
- Exposes a loopback CDP endpoint (default `19222`, disable with `--no-cdp` or set with `--cdp-port`).
- Dev server (`3000`), HMR WebSocket (`23333`), and MCP (`23334`) ports auto-increment when busy unless explicitly pinned.
- Session metadata is written to `.addfox/session.json` (`sessionId`, `sessionToken`, `buildId`, `mcpUrl`, `cdpUrl`, `wsPort`, `pid`). Query logs from the terminal with `addfox logs --json`.
- **Local authentication**: control WebSocket handshakes and event ingestion require the session's random `sessionToken`, and web-page origins (`http://` / `https://`) are rejected.

## Connect Your Coding Agent

### Claude Code

```bash
claude mcp add --transport http addfox http://127.0.0.1:23334/mcp
```

### Cursor / Generic MCP Config (`mcp.json`)

Projects created with `addfox create` already include `.mcp.json`. In an existing project, run `addfox mcp init` to write or refresh `.mcp.json` with the local MCP endpoint:

```json
{
  "mcpServers": {
    "addfox": {
      "url": "http://127.0.0.1:23334/mcp"
    }
  }
}
```

### Pairing with chrome-devtools-mcp / Playwright

Attach `chrome-devtools-mcp --browserUrl <cdpUrl>` or Playwright `chromium.connectOverCDP(cdpUrl)` using `.addfox/session.json` for trusted user-gesture clicks (granting `activeTab`), screenshots, and performance traces, while Addfox MCP handles build state, cross-context events, permission checks, and acknowledged reloads.

## Available Tools

| Tool | Description |
| :--- | :--- |
| `get_session` | Handshake returning Addfox version, `sessionId`, `buildId`, compile state/errors, `browserAttached`, `cdpUrl`, and event counts. |
| `query_events` | Unified query across contexts for `console` logs, uncaught errors, and failed network requests. Filters: `kind`, `level` (defaults to `["error", "warn"]`; pass all levels for full console output), `context`, `contains`, `since` (`current_build` / `previous_build` / numeric `seq`), `limit` (default 20, max 100), `format` (`compact` / `full`), `clear`. |
| `inspect_extension` | Inspect `manifest` (resolved manifest + entries), `storage` (`chrome.storage`), or `dom` (rendered DOM of an extension surface or content script). |
| `control_extension` | Run `reload`, `clear_events`, `open_surface` (popup/options/sidepanel), or `set_storage`, waiting for browser ACK. |
| `query_extension_docs` | Fetch live Chrome / MDN docs enriched with `projectCheck` (missing permissions/entries + config snippet), `mv3Notes`, and `firefoxCompatibility`. |

> Legacy tool names (`get_extension_status`, `get_runtime_errors`, `clear_runtime_errors`, `reload_extension`, `inspect_manifest_and_entries`) remain callable for backward compatibility.
