import { describe, it, expect, afterEach } from "@rstest/core";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  clearExtensionDocCache,
  extractReadableDocText,
  filterDocSection,
  queryOfficialExtensionDocs,
  resolveExtensionDocUrl,
  startAddfoxMcpServer,
  type AddfoxMcpContext,
  type AddfoxMcpServerHandle,
  type ExtensionErrorPayload,
  type ReloadKind,
} from "../src/index.ts";

describe("Addfox local MCP server", () => {
  let server: AddfoxMcpServerHandle | null = null;
  let tempDir: string | null = null;

  afterEach(async () => {
    if (server) {
      await server.close();
      server = null;
    }
    if (tempDir) {
      rmSync(tempDir, { recursive: true, force: true });
      tempDir = null;
    }
  });

  function createContext(overrides?: Partial<AddfoxMcpContext>): {
    ctx: AddfoxMcpContext;
    errors: ExtensionErrorPayload[];
    reloads: ReloadKind[];
  } {
    tempDir = mkdtempSync(join(tmpdir(), "addfox-mcp-test-"));
    const errors: ExtensionErrorPayload[] = [
      { entry: "background", type: "error", message: "SW crashed", time: 1000 },
      { entry: "popup", type: "unhandledrejection", message: "Popup failed", time: 2000 },
    ];
    const reloads: ReloadKind[] = [];
    const ctx: AddfoxMcpContext = {
      version: "0.2.10",
      root: tempDir,
      outputRoot: ".addfox",
      distPath: tempDir,
      browser: "chromium",
      launch: "chrome",
      debug: true,
      hotReload: true,
      entries: [
        { name: "background", scriptPath: join(tempDir, "app/background/index.ts") },
        { name: "popup", scriptPath: join(tempDir, "app/popup/index.tsx"), html: true },
      ],
      getDevServerUrl: () => "http://localhost:3000",
      getCompileState: () => ({
        status: "ready",
        compileCount: 2,
        lastCompileMs: 120,
        lastCompiledAt: "2026-12-06T00:00:00.000Z",
        buildErrors: [],
      }),
      getManifestFallback: () => ({ manifest_version: 3, name: "Fallback Ext", version: "1.0.0" }),
      getRuntimeErrors: (entry?: string) =>
        entry ? errors.filter((e) => e.entry === entry) : [...errors],
      clearRuntimeErrors: () => {
        errors.length = 0;
      },
      triggerReload: (kind) => {
        reloads.push(kind);
      },
      ...overrides,
    };
    return { ctx, errors, reloads };
  }

  async function rpc(url: string, body: unknown) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    return { status: res.status, json: text ? JSON.parse(text) : null };
  }

  it("handles health check, initialize, ping, notifications, and tools/list", async () => {
    const { ctx } = createContext();
    server = await startAddfoxMcpServer(ctx, 0);

    const health = await fetch(`http://127.0.0.1:${server.port}/health`);
    expect(health.status).toBe(200);
    expect(await health.json()).toEqual({ ok: true, server: "addfox-dev", version: "0.2.10" });

    const init = await rpc(server.url, { jsonrpc: "2.0", id: 1, method: "initialize", params: {} });
    expect(init.status).toBe(200);
    expect(init.json.result.serverInfo).toEqual({ name: "addfox-dev", version: "0.2.10" });
    expect(init.json.result.capabilities.tools).toEqual({});

    const notif = await rpc(server.url, { jsonrpc: "2.0", method: "notifications/initialized" });
    expect(notif.status).toBe(202);

    const ping = await rpc(server.url, { jsonrpc: "2.0", id: 2, method: "ping" });
    expect(ping.json.result).toEqual({});

    const list = await rpc(server.url, { jsonrpc: "2.0", id: 3, method: "tools/list" });
    const toolNames = list.json.result.tools.map((t: { name: string }) => t.name);
    expect(toolNames).toEqual([
      "get_session",
      "query_events",
      "inspect_extension",
      "control_extension",
      "query_extension_docs",
    ]);
  });

  it("exposes unified session, events, inspect, and control tools while keeping legacy aliases", async () => {
    const { createRuntimeEventStore } = await import("@addfox/common");
    const store = createRuntimeEventStore({ sessionId: "test-session" });
    store.ingest([
      { kind: "console", level: "error", context: "background", message: "boom" },
      { kind: "network", level: "error", context: "content", message: "HTTP 500", url: "https://api.test" },
      { kind: "console", level: "log", context: "popup", message: "mounted" },
    ], 2);
    const { ctx } = createContext({
      sessionId: "test-session",
      getBuildId: () => 2,
      getEventStore: () => store,
      getBrowserAttached: () => true,
      control: async (cmd) => ({
        actionId: "a1",
        ok: true,
        data: cmd.action === "inspect_storage" ? { theme: "dark" } : { reloaded: true },
      }),
    });
    server = await startAddfoxMcpServer(ctx, 0);

    const sessionRes = await rpc(server.url, {
      jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "get_session", arguments: {} },
    });
    const sessionData = JSON.parse(sessionRes.json.result.content[0].text);
    expect(sessionData.sessionId).toBe("test-session");
    expect(sessionData.browserAttached).toBe(true);
    expect(sessionData.eventCounts.byKind.network).toBe(1);

    const eventsRes = await rpc(server.url, {
      jsonrpc: "2.0", id: 2, method: "tools/call",
      params: { name: "query_events", arguments: { level: ["error"], since: "current_build" } },
    });
    const eventsData = JSON.parse(eventsRes.json.result.content[0].text);
    expect(eventsData.count).toBe(2);
    let cursor = 0;
    for (const expected of eventsData.events) {
      const page = await rpc(server.url, {
        jsonrpc: "2.0", id: 12, method: "tools/call",
        params: { name: "query_events", arguments: { level: ["error"], since: cursor, limit: 1 } },
      });
      const data = JSON.parse(page.json.result.content[0].text);
      expect(data.events).toEqual([expected]);
      expect(data.lastSeq).toBe(expected.seq);
      cursor = data.lastSeq;
    }

    const storageRes = await rpc(server.url, {
      jsonrpc: "2.0", id: 3, method: "tools/call",
      params: { name: "inspect_extension", arguments: { target: "storage", area: "sync" } },
    });
    expect(JSON.parse(storageRes.json.result.content[0].text)).toEqual({ theme: "dark" });

    const reloadRes = await rpc(server.url, {
      jsonrpc: "2.0", id: 4, method: "tools/call",
      params: { name: "control_extension", arguments: { action: "reload" } },
    });
    expect(JSON.parse(reloadRes.json.result.content[0].text).data).toEqual({ reloaded: true });

    const legacyManifest = await rpc(server.url, {
      jsonrpc: "2.0", id: 5, method: "tools/call",
      params: { name: "inspect_manifest_and_entries", arguments: {} },
    });
    expect(JSON.parse(legacyManifest.json.result.content[0].text).entries).toHaveLength(2);
  });

  it("executes all 5 MCP tools cleanly", async () => {
    const { ctx, errors, reloads } = createContext();
    writeFileSync(
      join(ctx.distPath, "manifest.json"),
      JSON.stringify({ manifest_version: 3, name: "Built Ext", version: "1.0.0" }),
      "utf-8"
    );
    server = await startAddfoxMcpServer(ctx, 0);

    // 1. get_extension_status
    const statusRes = await rpc(server.url, {
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "get_extension_status", arguments: {} },
    });
    const statusData = JSON.parse(statusRes.json.result.content[0].text);
    expect(statusData.browser).toBe("chromium");
    expect(statusData.devServerUrl).toBe("http://localhost:3000");
    expect(statusData.compile.status).toBe("ready");
    expect(statusData.runtimeErrorCount).toBe(2);

    // 2. get_runtime_errors (filtered by entry)
    const errRes = await rpc(server.url, {
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: { name: "get_runtime_errors", arguments: { entry: "background" } },
    });
    const errData = JSON.parse(errRes.json.result.content[0].text);
    expect(errData.count).toBe(1);
    expect(errData.errors[0].message).toBe("SW crashed");

    // 3. clear_runtime_errors
    const clearRes = await rpc(server.url, {
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "clear_runtime_errors", arguments: {} },
    });
    const clearData = JSON.parse(clearRes.json.result.content[0].text);
    expect(clearData).toEqual({ cleared: true, previousCount: 2 });
    expect(errors.length).toBe(0);

    // 4. reload_extension
    const reloadRes = await rpc(server.url, {
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: { name: "reload_extension", arguments: { kind: "toggle-extension-refresh-page" } },
    });
    const reloadData = JSON.parse(reloadRes.json.result.content[0].text);
    expect(reloadData).toMatchObject({ triggered: true, kind: "toggle-extension-refresh-page" });
    expect(reloads).toEqual(["toggle-extension-refresh-page"]);

    // 5. inspect_manifest_and_entries
    const inspectRes = await rpc(server.url, {
      jsonrpc: "2.0",
      id: 5,
      method: "tools/call",
      params: { name: "inspect_manifest_and_entries", arguments: {} },
    });
    const inspectData = JSON.parse(inspectRes.json.result.content[0].text);
    expect(inspectData.manifest.name).toBe("Built Ext");
    expect(inspectData.entries).toHaveLength(2);
    expect(inspectData.aiFiles.metaMd).toContain("meta.md");
  });

  it("returns structured errors for unknown methods, unknown tools, and invalid JSON", async () => {
    const { ctx } = createContext();
    server = await startAddfoxMcpServer(ctx, 0);

    const unknownMethod = await rpc(server.url, { jsonrpc: "2.0", id: 1, method: "nope/method" });
    expect(unknownMethod.json.error.code).toBe(-32601);

    const unknownTool = await rpc(server.url, {
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: { name: "does_not_exist", arguments: {} },
    });
    expect(unknownTool.json.result.isError).toBe(true);

    const badJson = await fetch(server.url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad",
    });
    expect(badJson.status).toBe(400);
  });

  it("resolves official Chrome (?hl=en) & MDN doc URLs, strips boilerplate, filters sections, and computes projectCheck", async () => {
    clearExtensionDocCache();

    expect(resolveExtensionDocUrl({ api: "chrome.sidePanel" }).url).toBe(
      "https://developer.chrome.com/docs/extensions/reference/api/sidePanel?hl=en"
    );
    expect(resolveExtensionDocUrl({ api: "manifest/permissions" }).url).toBe(
      "https://developer.chrome.com/docs/extensions/reference/manifest/permissions?hl=en"
    );
    expect(resolveExtensionDocUrl({ query: "如何实现侧边栏功能" }).url).toBe(
      "https://developer.chrome.com/docs/extensions/reference/api/sidePanel?hl=en"
    );
    expect(resolveExtensionDocUrl({ api: "tabs", source: "mdn" }).url).toBe(
      "https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/tabs"
    );
    expect(() => resolveExtensionDocUrl({ api: "https://example.com/evil" })).toThrow(
      /Only official developer\.chrome\.com/
    );

    const parsed = extractReadableDocText(
      "<html><head><title>chrome.tabs | Chrome for Developers</title></head><body><article><div>Home - Docs</div><h1>chrome.tabs</h1><p>Stay organized with collections Save and categorize content based on your preferences.</p><p>Use the tabs API.</p><h2>Methods</h2><pre>chrome.tabs.query({ active: true })</pre><h2>Events</h2><p>onUpdated</p></article></body></html>"
    );
    expect(parsed.title).toBe("chrome.tabs | Chrome for Developers");
    expect(parsed.text.startsWith("# chrome.tabs")).toBe(true);
    expect(parsed.text).not.toContain("Home - Docs");
    expect(parsed.text).not.toContain("Stay organized with collections");

    const methodsOnly = filterDocSection(parsed.text, "methods");
    expect(methodsOnly).toContain("## Methods");
    expect(methodsOnly).toContain("chrome.tabs.query");
    expect(methodsOnly).not.toContain("## Events");

    let fetchCount = 0;
    const mockFetch = (async () => {
      fetchCount++;
      return new Response(
        "<title>chrome.sidePanel</title><main><h1>chrome.sidePanel</h1><p>Open a side panel.</p><h2>Methods</h2><p>open()</p></main>",
        { status: 200 }
      );
    }) as unknown as typeof fetch;

    const first = await queryOfficialExtensionDocs(
      {
        api: "chrome.sidePanel",
        section: "methods",
        project: {
          manifest: { permissions: ["storage"] },
          entryNames: ["background", "popup"],
          targetBrowser: "chromium",
        },
      },
      mockFetch
    );
    expect(first.cached).toBe(false);
    expect(first.api).toBe("sidePanel");
    expect(first.section).toBe("methods");
    expect(first.content).toContain("## Methods");
    expect(first.mv3Notes.length).toBeGreaterThan(0);
    expect(first.firefoxCompatibility).toContain("sidebar_action");
    expect(first.projectCheck).not.toBeNull();
    expect(first.projectCheck?.missingPermissions).toEqual(["sidePanel"]);
    expect(first.projectCheck?.recommendedEntry).toBe("app/sidepanel/index.tsx");
    expect(first.projectCheck?.hasRecommendedEntry).toBe(false);
    expect(first.projectCheck?.addfoxConfigSnippet).toContain('"sidePanel"');

    const second = await queryOfficialExtensionDocs({ api: "sidePanel", section: "overview" }, mockFetch);
    expect(second.cached).toBe(true);
    expect(second.content).toContain("Open a side panel.");
    expect(fetchCount).toBe(1);
  });
});
