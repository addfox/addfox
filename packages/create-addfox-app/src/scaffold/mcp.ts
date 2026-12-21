import { writeFileSync } from "node:fs";
import { resolve } from "node:path";

export const DEFAULT_MCP_URL = "http://127.0.0.1:23334/mcp";

export function writeMcpJson(root: string, mcpUrl = DEFAULT_MCP_URL): string {
  const filePath = resolve(root, ".mcp.json");
  writeFileSync(
    filePath,
    JSON.stringify({ mcpServers: { addfox: { type: "http", url: mcpUrl } } }, null, 2) + "\n",
    "utf-8"
  );
  return filePath;
}
