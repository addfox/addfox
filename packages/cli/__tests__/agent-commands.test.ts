import { describe, expect, it, afterEach, rstest } from "@rstest/core";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runLogs, runMcp } from "../src/commands/index.ts";
import { getEventLogPath, getSessionFilePath, writeSessionFile, type AddfoxSessionInfo } from "@addfox/common";

async function vi_waitMicrotasks(): Promise<void> {
  await new Promise((r) => setImmediate(r));
}

describe("agent CLI commands (logs & mcp)", () => {
  let tempDir: string | null = null;
  let logSpy: ReturnType<typeof rstest.spyOn> | null = null;

  afterEach(() => {
    logSpy?.mockRestore();
    rstest.restoreAllMocks();
    if (tempDir) {
      rmSync(tempDir, { recursive: true, force: true });
      tempDir = null;
    }
  });

  it("prints offline ndjson logs as JSON with filters", async () => {
    tempDir = mkdtempSync(join(tmpdir(), "addfox-logs-cmd-"));
    mkdirSync(join(tempDir, ".addfox"), { recursive: true });
    writeFileSync(
      getEventLogPath(tempDir),
      [
        JSON.stringify({ seq: 1, context: "background", level: "error", message: "SW boom" }),
        JSON.stringify({ seq: 2, context: "popup", level: "log", message: "hello" }),
      ].join("\n") + "\n"
    );
    logSpy = rstest.spyOn(console, "log").mockImplementation(() => {});
    await runLogs(tempDir, ["logs", "--json", "--all", "--level", "error"], ".addfox");
    expect(logSpy).toHaveBeenCalledTimes(1);
    expect(String(logSpy.mock.calls[0][0])).toContain("SW boom");

    logSpy.mockClear();
    await runLogs(tempDir, ["logs"], ".addfox");
    expect(String(logSpy.mock.calls[0][0])).toContain("SW boom");
  });

  it("queries live MCP session for logs and falls back to empty message", async () => {
    tempDir = mkdtempSync(join(tmpdir(), "addfox-logs-live-"));
    const session: AddfoxSessionInfo = {
      schemaVersion: 1,
      sessionId: "s-live",
      pid: process.pid,
      status: "ready",
      root: tempDir,
      distPath: tempDir,
      browser: "chrome",
      buildId: 1,
      compileStatus: "ready",
      wsPort: 23333,
      mcpPort: 23334,
      mcpUrl: "http://127.0.0.1:23334/mcp",
      startedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await writeSessionFile(getSessionFilePath(tempDir), session);
    rstest.spyOn(process, "kill").mockImplementation(() => true);
    const fetchMock = rstest.fn(async (_url: unknown, init?: { body?: string }) => {
      const body = JSON.parse(init?.body ?? "{}");
      const events = body.params?.arguments?.contains
        ? []
        : [{ seq: 5, context: "content", level: "warn", message: "live warn" }];
      return new Response(
        JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          result: { content: [{ type: "text", text: JSON.stringify({ events, lastSeq: 5 }) }] },
        })
      );
    });
    rstest.stubGlobal("fetch", fetchMock);
    logSpy = rstest.spyOn(console, "log").mockImplementation(() => {});
    await runLogs(tempDir, ["logs", "--json", "--context=content", "--all"], ".addfox");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const sentArgs = JSON.parse((fetchMock.mock.calls[0][1] as { body: string }).body).params.arguments;
    expect(sentArgs.level).toEqual(["debug", "log", "info", "warn", "error"]);
    expect(String(logSpy.mock.calls[0][0])).toContain("live warn");

    logSpy.mockClear();
    await runLogs(tempDir, ["logs", "--contains", "nothing"], ".addfox");
    expect(logSpy).not.toHaveBeenCalled();
  });

  it("follows live MCP logs until the session endpoint closes", async () => {
    tempDir = mkdtempSync(join(tmpdir(), "addfox-logs-follow-"));
    const session: AddfoxSessionInfo = {
      schemaVersion: 1,
      sessionId: "s-follow",
      pid: process.pid,
      status: "ready",
      root: tempDir,
      distPath: tempDir,
      browser: "chrome",
      buildId: 1,
      compileStatus: "ready",
      wsPort: 23333,
      mcpPort: 23334,
      mcpUrl: "http://127.0.0.1:23334/mcp",
      startedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await writeSessionFile(getSessionFilePath(tempDir), session);
    rstest.spyOn(process, "kill").mockImplementation(() => true);
    let call = 0;
    const fetchMock = rstest.fn(async () => {
      call += 1;
      return {
        json: async () => ({
          jsonrpc: "2.0",
          id: 1,
          result: { content: [{ type: "text", text: JSON.stringify({ events: [], lastSeq: 0 }) }] },
        }),
      } as unknown as Response;
    });
    rstest.stubGlobal("fetch", fetchMock);
    logSpy = rstest.spyOn(console, "log").mockImplementation(() => {});
    const pending = runLogs(tempDir, ["logs", "--follow"], ".addfox");
    await new Promise((r) => setTimeout(r, 60));
    process.emit("SIGINT");
    await pending;
    expect(call).toBe(1);
  });

  it("leaves malformed MCP files untouched", async () => {
    tempDir = mkdtempSync(join(tmpdir(), "addfox-invalid-mcp-"));
    const file = join(tempDir, ".mcp.json");
    for (const raw of ['{"other":true,}', '[]', '{"mcpServers":null}']) {
      writeFileSync(file, raw);
      await expect(runMcp(tempDir, ["mcp", "init"])).rejects.toThrow(/mcp.json/);
      expect(readFileSync(file, "utf-8")).toBe(raw);
      expect(existsSync(join(tempDir, ".agents"))).toBe(false);
    }
  });

  it("writes .mcp.json and preserves other MCP servers", async () => {
    tempDir = mkdtempSync(join(tmpdir(), "addfox-mcp-init-"));
    writeFileSync(
      join(tempDir, ".mcp.json"),
      JSON.stringify({ mcpServers: { other: { command: "node" } }, extra: true })
    );
    logSpy = rstest.spyOn(console, "log").mockImplementation(() => {});
    await runMcp(tempDir, ["mcp", "init"]);
    expect(existsSync(join(tempDir, ".agents"))).toBe(false);
    const mcp = JSON.parse(readFileSync(join(tempDir, ".mcp.json"), "utf-8"));
    expect(mcp.extra).toBe(true);
    expect(mcp.mcpServers.other).toEqual({ command: "node" });
    expect(mcp.mcpServers.addfox).toEqual({ type: "http", url: "http://127.0.0.1:23334/mcp" });

    logSpy.mockClear();
    await runMcp(tempDir, ["mcp", "unknown"]);
    expect(String(logSpy.mock.calls[0][0])).toContain("Usage:");
  });
});
