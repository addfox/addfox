import { describe, it, expect, afterEach } from "@rstest/core";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { generateAgentsMd, writeAgentsMd } from "../src/scaffold/agents.ts";
import { writeMcpJson } from "../src/scaffold/mcp.ts";

describe("create-addfox-app AGENTS.md generator", () => {
  let tempDir: string | null = null;

  afterEach(() => {
    if (tempDir) {
      rmSync(tempDir, { recursive: true, force: true });
      tempDir = null;
    }
  });

  it("generates AGENTS.md with skills install, MCP tools, MV3 guardrails, and package manager commands", () => {
    const content = generateAgentsMd({
      projectName: "my-sniffer",
      framework: "react",
      language: "ts",
      styleEngine: "tailwindcss",
      packageManager: "pnpm",
      entries: ["background", "content", "popup"],
      hasTests: true,
    });

    expect(content).toContain("# AGENTS.md");
    expect(content).toContain("my-sniffer");
    expect(content).toContain("pnpx skills add addfox/skills");
    expect(content).toContain("pnpx addfox mcp init");
    expect(content).not.toContain("skills sync");
    expect(content).toContain("addfox.config.ts");
    expect(content).toContain("`app/background/`, `app/content/`, `app/popup/`");
    expect(content).toContain("query_extension_docs");
    expect(content).toContain("get_session");
    expect(content).toContain("query_events");
    expect(content).toContain("inspect_extension");
    expect(content).toContain("control_extension");
    expect(content).not.toContain("mountContentUI");
    expect(content).toContain("pnpm test");
  });

  it("writes AGENTS.md to target directory", () => {
    tempDir = mkdtempSync(join(tmpdir(), "addfox-agents-md-"));
    const outPath = writeAgentsMd(tempDir, {
      projectName: "demo-ext",
      framework: "vue",
      language: "js",
      styleEngine: "none",
      packageManager: "npm",
      entries: ["__all__"],
    });

    expect(existsSync(outPath)).toBe(true);
    const written = readFileSync(outPath, "utf-8");
    expect(written).toContain("npx skills add addfox/skills");
    expect(written).toContain("addfox.config.js");
    expect(written).not.toContain("npm run test");
  });

  it("writes .mcp.json pointing to the local Addfox MCP server", () => {
    tempDir = mkdtempSync(join(tmpdir(), "addfox-mcp-json-"));
    const outPath = writeMcpJson(tempDir);
    const mcp = JSON.parse(readFileSync(outPath, "utf-8"));
    expect(mcp).toEqual({
      mcpServers: { addfox: { type: "http", url: "http://127.0.0.1:23334/mcp" } },
    });
  });
});
