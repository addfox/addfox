import { expect, test } from "@playwright/test";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

for (const mcp of [false, true]) {
  test(`Firefox reloads config and scripts ${mcp ? "with MCP" : "without MCP"}`, async () => {
    const binary = process.env.ADDFOX_TEST_FIREFOX;
    test.skip(!binary, "Set ADDFOX_TEST_FIREFOX to a native Firefox executable");
    const cwd = mkdtempSync(resolve("examples/addfox-with-react/.firefox-session-"));
    const write = (file: string, text: string) => writeFileSync(join(cwd, file), text);
    const server = createServer((req, res) => {
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end("<title>Firefox test</title>");
    });
    await new Promise<void>(done => server.listen(0, "127.0.0.1", done));
    const { port } = server.address() as { port: number };
    const config = (version: number) => write("addfox.config.ts", `
      export default { experiments: { headless: true }, browser: { firefox: { path: ${JSON.stringify(binary)} } }, manifest: {
        name: "Firefox session test", version: "0.0.${version}", manifest_version: 3,
        browser_specific_settings: { gecko: { id: "session-test@addfox.local" } },
        permissions: ["storage", "tabs"], host_permissions: ["http://127.0.0.1/*"],
        content_scripts: [{ matches: ["http://127.0.0.1/*"] }]
      } };
    `);
    mkdirSync(join(cwd, "app"));
    write("package.json", '{"name":"firefox-session","type":"module"}');
    write("app/background.ts", `
      const version = browser.runtime.getManifest().version;
      console.warn("bg-" + version);
      if (version === "0.0.1") browser.tabs.create({url:"http://127.0.0.1:${port}/test"});
    `);
    write("app/content.ts", 'console.warn("content-" + browser.runtime.getManifest().version + location.pathname);');
    config(1);
    const cli = resolve("packages/addfox/bin/addfox.mjs");
    const dev = spawn(process.execPath, ["--import", "data:text/javascript,process.on('message',()=>process.emit('SIGINT'))",
      cli, "dev", "-b", "firefox", ...(mcp ? ["--mcp"] : [])], {
      cwd, windowsHide: true, stdio: ["ignore", "pipe", "pipe", "ipc"],
      env: { ...process.env, NO_COLOR: undefined },
    });
    let output = "";
    let logs = "";
    let tail: ReturnType<typeof spawn> | undefined;
    dev.stdout!.on("data", d => output += d);
    dev.stderr!.on("data", d => output += d);
    const read = (file: string) => {
      try { return readFileSync(join(cwd, ".addfox", file), "utf8"); } catch { return ""; }
    };
    const session = () => JSON.parse(read("session.json") || "{}");
    const rpc = async (name: string, args = {}) => {
      const res = await fetch(session().mcpUrl, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }),
      });
      const data = await res.json();
      if (data.error || data.result?.isError) throw new Error(JSON.stringify(data));
      return JSON.parse(data.result.content[0].text);
    };
    const count = (message: string) => read("logs.ndjson").split("\n").filter(line => line.includes(message)).length;
    try {
      await expect.poll(() => count("bg-0.0.1"), { timeout: 18000 }).toBe(1);
      await expect.poll(() => count("content-0.0.1"), { timeout: 5000 }).toBe(1);
      const initial = session();
      expect(output).not.toContain("Browser was closed");
      expect(Boolean(initial.mcpUrl)).toBe(mcp);
      if (mcp) {
        await expect.poll(async () => (await rpc("get_session")).browserAttached).toBe(true);
        expect((await rpc("query_events", { level: ["warn"] })).events.map((e: { message: string }) => e.message)).toContain("bg-0.0.1");
      }
      tail = spawn(process.execPath, [cli, "logs", "--follow", "--json"], { cwd, windowsHide: true });
      tail.stdout!.on("data", d => logs += d);
      await expect.poll(() => logs).toContain("content-0.0.1");
      config(2);
      await expect.poll(() => session().buildId, { timeout: 10000 }).toBeGreaterThan(initial.buildId);
      expect(session().sessionId).toBe(initial.sessionId);
      expect(initial.cdpPort).toBeUndefined();
      await expect.poll(() => count("bg-0.0.2"), { timeout: 6000 }).toBe(1);
      await expect.poll(() => count("content-0.0.2")).toBe(1);
      await expect.poll(() => logs).toContain("content-0.0.2");
      if (mcp) {
        const latest = await rpc("query_events", { since: "current_build", level: ["warn"] });
        expect(latest.events.map((e: { message: string }) => e.message)).toContain("bg-0.0.2");
        await rpc("control_extension", { action: "reload" });
        await expect.poll(() => count("bg-0.0.2")).toBe(2);
        await expect.poll(() => count("content-0.0.2")).toBe(2);
        await rpc("control_extension", { action: "set_storage", area: "local", items: { test: 123 } });
        expect(await rpc("inspect_extension", { target: "storage", area: "local", keys: ["test"] })).toEqual({ test: 123 });
      }
      const before = count("bg-0.0.2");
      write("app/content.ts", 'console.warn("changed-content");');
      await expect.poll(() => logs, { timeout: 10000 }).toContain("changed-content");
      expect(count("bg-0.0.2")).toBe(before + 1);
    } catch (error) {
      console.error(output.slice(-1500), read("logs.ndjson").slice(-1000));
      throw error;
    } finally {
      server.close();
      tail?.kill();
      if (dev.connected) dev.send("shutdown");
      await expect.poll(() => dev.exitCode !== null).toBe(true);
      await expect(async () => rmSync(cwd, { recursive: true, force: true })).toPass({ timeout: 8000 });
    }
  });
}
