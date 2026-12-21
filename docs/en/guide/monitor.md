---
title: Runtime Monitor
---

# Runtime Monitor

In development (`addfox dev`), Addfox automatically injects a lightweight runtime event bridge into every extension entry. It captures console output, uncaught exceptions, unhandled promise rejections, and failed network requests, making them available in the terminal, local log files, and MCP tools.

## What it captures

- **Contexts**: `background`, `content`, `popup`, `options`, `sidepanel`, and other entries
- **Console**: `debug`, `log`, `info`, `warn`, and `error` calls
- **Errors**: uncaught script errors and `unhandledrejection` events, with 100 ms deduplication for repeated reports of the same error
- **Network**: failed `fetch` / `XMLHttpRequest` requests and HTTP 4xx/5xx responses

## Where the data goes

1. **Terminal**: uncaught errors are printed immediately. Passing `--debug` (or setting `debug: true`) also prints a structured AI-ready error block and writes `.addfox/error.md`.
2. **NDJSON log file**: all events are appended to `.addfox/logs.ndjson` (rotated at 5 MB with one backup). The in-memory event buffer is capped at **500 events and 1 MB**.
3. **CLI & MCP**: query logs from the terminal with `addfox logs`, or start the MCP server with `addfox dev --mcp` to let coding agents query live events.

## Querying logs

```bash
# Print recent logs (human-readable)
addfox logs

# Machine-readable NDJSON for scripts and agents (no startup banner)
addfox logs --json

# Include all levels (debug/log/info/warn/error), not just errors and warnings
addfox logs --all --limit 100
```

## Local security

Dev runtime traffic binds strictly to `127.0.0.1`. Addfox generates a random `sessionToken` per dev session, stores it in `.addfox/session.json` (`0600` permissions on POSIX), and requires it on control WebSocket handshakes and event ingestion. Browser web-page origins (`http://` / `https://`) are always rejected.

## Firefox note

Firefox extension runtime/debug mechanics differ from Chromium (especially background lifecycle and debugging channels), so runtime behavior may not be identical across browsers.

If behavior differs in Firefox, validate together with native Firefox debugging tools (`about:debugging`).

## Notes

- Dev-only (`addfox dev`)
- Removed from production builds
- Event data stays on your local machine and is never uploaded

## Related

- [`debug`](/config/debug) — verbose error blocks and `.addfox/error.md`
- [MCP Server](/guide/ai/mcp) — query live events and control the extension from AI tools
