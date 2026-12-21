import { randomUUID } from "node:crypto";
import { renameSync, unlinkSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { getSessionFilePath, isSessionAlive, readSessionFile } from "@addfox/common";

export async function writeMcpConfig(
  root: string,
  outputRoot = ".addfox"
): Promise<{ mcpJsonPath: string; mcpUrl: string }> {
  const session = await readSessionFile(getSessionFilePath(root, outputRoot));
  const mcpUrl = isSessionAlive(session) && session.mcpUrl ? session.mcpUrl : "http://127.0.0.1:23334/mcp";
  const mcpJsonPath = join(root, ".mcp.json");
  let mcpConfig: { mcpServers?: Record<string, unknown> } = {};
  if (existsSync(mcpJsonPath)) {
    try {
      mcpConfig = JSON.parse(readFileSync(mcpJsonPath, "utf-8"));
    } catch {
      throw new Error(`Cannot read or parse ${mcpJsonPath}. Fix the file before running mcp init.`);
    }
    const isRecord = (value: unknown) => value !== null && typeof value === "object" && !Array.isArray(value);
    if (!isRecord(mcpConfig) || ("mcpServers" in mcpConfig && !isRecord(mcpConfig.mcpServers))) {
      throw new Error(`Invalid ${mcpJsonPath}. Expected an object with an optional mcpServers object.`);
    }
  }
  mcpConfig.mcpServers = {
    ...mcpConfig.mcpServers,
    addfox: { type: "http", url: mcpUrl },
  };
  const tmp = `${mcpJsonPath}.${randomUUID()}.tmp`;
  try {
    writeFileSync(tmp, JSON.stringify(mcpConfig, null, 2) + "\n", { flag: "wx", mode: 0o600 });
    renameSync(tmp, mcpJsonPath);
  } finally {
    if (existsSync(tmp)) unlinkSync(tmp);
  }
  return { mcpJsonPath, mcpUrl };
}

export async function runMcp(root: string, argv: string[], outputRoot = ".addfox"): Promise<void> {
  const sub = argv[1] ?? "init";
  if (sub !== "init" || argv.length > 2) {
    console.log("Usage: addfox mcp init");
    return;
  }
  const { mcpJsonPath, mcpUrl } = await writeMcpConfig(root, outputRoot);
  console.log(`Updated ${mcpJsonPath} with MCP endpoint ${mcpUrl}`);
}
