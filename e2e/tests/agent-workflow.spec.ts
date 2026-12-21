import { test, expect, run } from "../fixtures/agent";
import { existsSync, readFileSync, readdirSync, unlinkSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "@playwright/test";
import { createServer } from "node:net";

const names = ["control_extension", "get_session", "inspect_extension", "query_events", "query_extension_docs"];

test("mcp init preserves user config and advertises the live port", async ({ project }) => {
  const devPort = createServer();
  const blocker = createServer();
  await new Promise<void>((done, reject) => blocker.once("error", (e: NodeJS.ErrnoException) =>
    e.code === "EADDRINUSE" ? done() : reject(e)).listen(23334, "127.0.0.1", done));
  try {
    // Occupy the same IPv4 interface that Rsbuild uses by default.
    await new Promise<void>((done, reject) => devPort.once("error", (e: NodeJS.ErrnoException) =>
      e.code === "EADDRINUSE" || e.code === "EACCES" ? done() : reject(e)).listen(3000, "127.0.0.1", done));
    await project.start();
    const session = project.session();
    expect(session.mcpPort).not.toBe(23334);
    const devUrl = new URL((await project.call("get_session")).devServerUrl);
    expect(devUrl.hostname).toBe("127.0.0.1");
    expect(devUrl.port).not.toBe("3000");
    project.write(".mcp.json", JSON.stringify({ other: 7, mcpServers: { existing: { command: "node" } } }));
    await project.cli("mcp", "init");
    const synced = project.read(".mcp.json");
    expect(JSON.parse(synced)).toEqual({ other: 7, mcpServers: {
      existing: { command: "node" }, addfox: { type: "http", url: session.mcpUrl },
    } });
    expect(synced).not.toContain(session.sessionToken);
    expect(existsSync(join(project.root, ".agents"))).toBe(false);
    await project.stop();
    await project.cli("mcp", "init");
    expect(project.json(".mcp.json").mcpServers.addfox.url).toBe("http://127.0.0.1:23334/mcp");
  } finally { blocker.close(); devPort.close(); }
});

test("bad MCP configuration fails before mcp init changes any file", async ({ project }) => {
  const broken = '{"mcpServers":{"keep":true},}';
  project.write(".mcp.json", broken);
  await expect(project.cli("mcp", "init")).rejects.toThrow(/mcp.json/);
  expect(project.read(".mcp.json")).toBe(broken);
  expect(existsSync(join(project.root, ".agents"))).toBe(false);
});

test("MCP client negotiates tools, checks manifest permissions and handles errors", async ({ project }) => {
  await project.start();
  const hello = await project.rpc("initialize", {
    protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "fixture", version: "1" },
  });
  expect(hello).toMatchObject({ serverInfo: { name: "addfox-dev" }, capabilities: { tools: {} } });
  await project.rpc("notifications/initialized");
  expect(await project.rpc("ping")).toEqual({});
  const { tools } = await project.rpc("tools/list");
  expect(tools.map((t: { name: string }) => t.name).sort()).toEqual(names);
  const manifest = await project.call("inspect_extension", { target: "manifest" });
  expect(manifest.manifest).toEqual(JSON.parse(readFileSync(join(project.session().distPath, "manifest.json"), "utf8")));
  const guidance = project.read(".addfox/llms.txt");
  for (const name of names) expect(guidance).toContain(name);
  const docs = await project.call("query_extension_docs", { api: "alarms" });
  expect(docs.content).toContain("fixture-alarms-reference");
  expect(docs.projectCheck.missingPermissions).toContain("alarms");
  expect((await project.call("query_extension_docs", { api: "alarms" })).cached).toBe(true);
  await expect(project.call("control_extension", { action: "reload", reloadKind: "typo" })).rejects.toThrow(/Unsupported reloadKind/);
  await expect(project.call("control_extension", { action: "typo" })).rejects.toThrow(/Unknown action/);
  await expect(project.call("control_extension", { action: "reload" })).rejects.toThrow(/not attached/);
  await expect(project.call("unknown_tool")).rejects.toThrow(/Unknown/);
  expect((await project.call("get_session")).browserAttached).toBe(false);
});

test("diagnose a runtime fault, repair it, verify new DOM, storage and fresh evidence", async ({ project }) => {
  project.write("app/content.ts", 'setTimeout(() => { throw new Error("Broken badge"); }, 50);');
  await project.start();
  const page = await project.attach(true);
  await expect.poll(async () => (await project.call("query_events", {
    context: ["content"], kind: ["error"], contains: "Broken badge",
  })).count).toBeGreaterThan(0);
  // The target and the reload manager establish separate WebSocket connections.
  await expect.poll(async () => {
    const manager = page.context().serviceWorkers().find(w => w.url().endsWith("/bg.js"));
    return manager?.evaluate("ws?.readyState");
  }).toBe(1);
  const before = await project.call("get_session");
  expect(before.lastSeq).toBeGreaterThan(0);
  expect(project.read(".addfox/error.md")).toContain("Broken badge");
  await project.call("control_extension", { action: "set_storage", items: { badge: "fixed" } });
  project.write("app/content.ts", `
    chrome.storage.local.get("badge").then(({badge}) => {
      document.querySelector("#status").textContent = badge;
      console.info("badge mounted");
    });
  `);
  await expect.poll(() => project.session().buildId).toBeGreaterThan(before.buildId);
  await expect.poll(async () => (await project.call("query_events", {
    since: before.lastSeq, context: ["background"], level: ["info"], contains: "worker-ready",
  })).count, { timeout: 8000 }).toBeGreaterThan(0);
  await expect(page.locator("#status")).toHaveText("fixed", { timeout: 12000 });
  const dom = await project.call("inspect_extension", { target: "dom", selector: "#status" });
  expect(dom.text).toBe("fixed");
  await expect.poll(async () => (await project.call("query_events", {
    since: before.lastSeq, level: ["info"], contains: "badge mounted",
  })).count).toBeGreaterThan(0);
  expect((await project.call("query_events", { since: before.lastSeq, level: ["error"] })).events).toEqual([]);
  const { stdout } = await project.cli("logs", "--json", "--context", "content", "--contains", "badge mounted");
  expect(JSON.parse(stdout.trim().split("\n")[0]).message).toBe("badge mounted");
  await project.call("control_extension", { action: "clear_events" });
  expect((await project.call("get_session")).eventCounts.total).toBe(0);
});

test("a broken build is visible to agents and recovery advances buildId", async ({ project }) => {
  await project.start();
  project.write("app/background.ts", "const broken = ;");
  await expect.poll(async () => (await project.call("get_session")).compile.status).toBe("error");
  const failed = await project.call("get_session");
  expect(failed.compile.buildErrors.length).toBeGreaterThan(0);
  project.write("app/background.ts", 'console.log("recovered");');
  await expect.poll(async () => (await project.call("get_session")).compile.status).toBe("ready");
  const recovered = await project.call("get_session");
  expect(recovered.compile.buildErrors).toEqual([]);
  expect(recovered.buildId).toBeGreaterThan(failed.buildId);
});

test("production build excludes runtime bridge and synthetic background across cache hits", async ({ project }) => {
  unlinkSync(join(project.root, "app/background.ts"));
  for (const label of ["before", "after"]) {
    project.write("app/content.ts", `console.log("release-${label}");`);
    await project.cli("build", "--no-open");
    const dir = join(project.root, ".addfox/extension/extension-chromium");
    const manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
    expect(manifest.background).toBeUndefined();
    expect(manifest.content_security_policy).toBeUndefined();
    const js = readFileSync(join(dir, manifest.content_scripts[0].js[0]), "utf8");
    expect(js).toContain("release-" + label);
    expect(js).not.toMatch(/__ADDFOX_SESSION_TOKEN__|addfox-events|addfox-target-hello/);
    expect(existsSync(join(project.root, ".addfox/session.json"))).toBe(false);
    expect(readdirSync(join(project.root, ".addfox/extension")).some(f => f.endsWith(".zip"))).toBe(true);
  }
});

test("a new scaffold guides agents to its installed Skill and preconfigured MCP", async ({ project }) => {
  // Skip the external skill installer and npm version lookup.
  project.write("offline.mjs", `
    import { syncBuiltinESMExports } from "node:module";
    import childProcess from "node:child_process";
    import { writeFileSync } from "node:fs";
    const original = childProcess.execSync;
    childProcess.execSync = (cmd, opts) => {
      if (cmd.startsWith("npm view ")) return "0.2.10";
      if (cmd.includes("skills add addfox/skills")) {
        writeFileSync("skills-installed.txt", cmd);
        return "";
      }
      return original(cmd, opts);
    };
    syncBuiltinESMExports();
  `);
  const bin = resolve("packages/addfox/bin/addfox.mjs");
  await run(process.execPath, ["--import", "./offline.mjs", bin, "create", "starter", "--framework",
    "vanilla", "--language", "ts", "--style", "none", "--unit", "--skills"], { cwd: project.root, timeout: 15000 });
  const instructions = project.read("starter/AGENTS.md");
  for (const term of [...names, "lastSeq", "compile.status", "addfox mcp init", "addfox.config.ts"]) {
    expect(instructions).toContain(term);
  }
  expect(instructions).not.toContain("skills sync");
  expect(project.json("starter/package.json").scripts.test).toBe("addfox test");
  expect(project.read("skills-installed.txt")).toContain("skills add addfox/skills");
  expect(project.json("starter/.mcp.json").mcpServers.addfox).toEqual({
    type: "http", url: "http://127.0.0.1:23334/mcp",
  });
});

test("a content event burst pages forward without gaps and survives offline CLI filtering", async ({ project }) => {
  project.write("app/content.ts", `
    document.addEventListener("burst", () => {
      for (let i = 0; i < 75; i++) console.warn("burst-" + i);
    });
    console.info("listener-ready");
  `);
  await project.start();
  const page = await project.attach();
  await expect.poll(async () => (await project.call("query_events", { level: ["info"], contains: "listener-ready" })).count).toBe(1);
  let since = (await project.call("get_session")).lastSeq;
  await page.evaluate(() => document.dispatchEvent(new Event("burst")));
  const filter = { context: ["content"], level: ["warn"], contains: "burst-" };
  await expect.poll(async () => (await project.call("query_events", { ...filter, since, limit: 100 })).count).toBe(75);
  const expected = Array.from({ length: 75 }, (_, i) => "burst-" + i);
  const messages: string[] = [];
  for (let i = 0; i < 6; i++) {
    const batch = await project.call("query_events", { ...filter, since, limit: 13 });
    expect(batch.count).toBe(Math.min(13, 75 - messages.length));
    expect(batch.lastSeq).toBeGreaterThan(since);
    since = batch.lastSeq;
    for (const event of batch.events) messages.push(event.message);
  }
  expect(messages).toEqual(expected);
  expect((await project.call("query_events", { ...filter, since })).count).toBe(0);
  await project.stop();
  const { stdout } = await project.cli("logs", "--json", "--level=warn", "--context=content", "--limit=100");
  expect(stdout.trim().split("\n").map(line => JSON.parse(line).message)).toEqual(expected);
});

test("headless CLI exposes the same loopback CDP target to Playwright and MCP", async ({ project }) => {
  project.write("addfox.config.ts", project.read("addfox.config.ts").replace("experiments:",
    `browser: { chrome: { path: ${JSON.stringify(chromium.executablePath())} } }, experiments:`));
  await project.start("--headless", "--cdp");
  await expect.poll(() => project.session().cdpUrl, { timeout: 15000 }).toMatch(/^ws:\/\/127\.0\.0\.1:/);
  const { cdpUrl } = await project.call("get_session");
  expect(cdpUrl).toBe(project.session().cdpUrl);
  const browser = await chromium.connectOverCDP(cdpUrl);
  try {
    const page = await browser.contexts()[0].newPage();
    await page.route("https://fixture.test/**", route => route.fulfill({ contentType: "text/html", body: "<main>CDP check</main>" }));
    await page.goto("https://fixture.test/");
    await expect.poll(async () => (await project.call("query_events", {
      level: ["info"], context: ["content"], contains: "content-ready",
    })).count).toBeGreaterThan(0);
    const dom = await project.call("inspect_extension", { target: "dom", selector: "main" });
    expect(dom.text).toBe(await page.locator("main").textContent());
  } finally {
    // connectOverCDP().close() only detaches. Release the temporary Chromium profile too.
    const session = await browser.newBrowserCDPSession();
    await session.send("Browser.close");
    await browser.close();
  }
});
