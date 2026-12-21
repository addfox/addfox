# @addfox/mcp

Local Streamable HTTP MCP server and official Chrome / MDN WebExtensions documentation lookup for [Addfox](https://addfox.dev).

```bash
addfox dev --mcp
# or with a custom port
addfox dev --mcp-port 24000
```

Exposes `http://127.0.0.1:23334/mcp` with tools for live compile status, cross-context runtime errors, extension reload, manifest/entry inspection, and official Chrome/MDN API docs with project-aware permission checks.

## Programmatic usage

```ts
import { startAddfoxMcpServer, queryOfficialExtensionDocs } from "@addfox/mcp";
```

## License

MIT
