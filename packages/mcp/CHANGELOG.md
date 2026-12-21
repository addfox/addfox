# @addfox/mcp

## 0.1.1

### Patch Changes

- Keep generated agent instructions aligned with the official Addfox Skills and MCP tools. Expose the session event cursor, reject unknown reload commands, and configure `.mcp.json` using the active session. Avoid competing reload manager connections on startup and probe the Rsbuild port on localhost.
- Add a unified AI-native dev runtime and closed-loop debugging workflow. Dev builds now always enable a single bounded runtime event pipeline (console, uncaught errors, and failed network requests with `seq`/`buildId`, 100 ms deduplication, and 5 MB NDJSON rotation) and a token-authenticated loopback control WebSocket, shared equally by human developers and agents without a separate agent mode. Includes dynamic port fallback, `.addfox/session.json` (with `0600` session token), a loopback CDP endpoint plus `--headless` mode with non-TTY stdin protection, five redesigned MCP tools (`get_session`, `query_events`, `inspect_extension`, `control_extension`, `query_extension_docs`) with legacy aliases, `addfox logs --json`, and `addfox mcp init` for `.mcp.json` configuration.
- Extract the local Streamable HTTP MCP server and Chrome/MDN extension docs lookup into the standalone `@addfox/mcp` package so MCP tools can be versioned independently of the build pipeline.
- Updated dependencies
  - @addfox/common@0.2.7
