# AI usage (@addfox/mcp)

## Purpose

Standalone local **Streamable HTTP MCP server** (`startAddfoxMcpServer`) and official Chrome / MDN extension docs lookup (`queryOfficialExtensionDocs`) used by `@addfox/cli` when `addfox dev --mcp` is enabled.

## Conventions

- Keep this package **free of Rsbuild / Rspack / HMR plugin dependencies** so MCP tools and docs lookup can be versioned and updated independently. Structural types (`AddfoxMcpContext`, `ExtensionErrorPayload`, `ReloadKind`, `McpEntryInfo`) live in `src/types.ts` and are satisfied by `@addfox/cli`.
- Bind the HTTP server strictly to `127.0.0.1` (`/mcp` JSON-RPC endpoint, `/health` readiness probe). MCP support is available in `addfox >= 0.2.10`.
- Only fetch official documentation from `developer.chrome.com` and `developer.mozilla.org`.

## Verification

- `pnpm --filter @addfox/mcp build`
- `pnpm --filter @addfox/mcp test`
