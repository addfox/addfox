import { chromium, expect, test as base, type BrowserContext } from "@playwright/test";
import { execFile, spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { promisify } from "node:util";

export const run = promisify(execFile);
const bin = resolve("packages/addfox/bin/addfox.mjs");

export class Project {
  readonly root = mkdtempSync(resolve("examples/addfox-with-react/.agent-"));
  private dev?: ChildProcess;
  private browser?: BrowserContext;
  private sequence = 0;
  output = "";

  constructor() {
    mkdirSync(join(this.root, "app"));
    this.write("package.json", '{"name":"agent-fixture","type":"module"}');
    this.write("addfox.config.ts", `export default {
      experiments: { mcp: true, cdp: false },
      manifest: { name: "Agent fixture", version: "1.0.0", manifest_version: 3,
        permissions: ["storage", "tabs"], content_scripts: [{ matches: ["https://fixture.test/*"] }] }
    };`);
    this.write("app/background.ts", 'console.info("worker-ready")');
    this.write("app/content.ts", 'console.info("content-ready")');
  }

  write(file: string, content: string) { writeFileSync(join(this.root, file), content); }
  read(file: string) { return readFileSync(join(this.root, file), "utf8"); }
  json(file: string) { return JSON.parse(this.read(file)); }
  session() { return this.json(".addfox/session.json"); }
  cli(...args: string[]) { return run(process.execPath, [bin, ...args], { cwd: this.root, timeout: 25000 }); }

  async start(...args: string[]) {
    // Keep docs lookup deterministic. Only the upstream HTML is substituted.
    this.write("docs.mjs", `
      const original = globalThis.fetch;
      globalThis.fetch = (url, init) => String(url).startsWith("https://developer.chrome.com/")
        ? Promise.resolve(new Response("<title>Alarms</title><main>fixture-alarms-reference</main>"))
        : original(url, init);
      process.on("message", () => process.emit("SIGINT"));
    `);
    const child = this.dev = spawn(process.execPath, ["--import", "./docs.mjs", bin, "dev",
      ...(args.includes("--headless") ? [] : ["--no-open"]), ...args],
      { cwd: this.root, windowsHide: true, stdio: ["ignore", "pipe", "pipe", "ipc"] });
    child.stdout!.on("data", data => this.output += data);
    child.stderr!.on("data", data => this.output += data);
    await expect.poll(() => {
      if (child.exitCode != null) throw new Error(this.output);
      try { return this.session().compileStatus; } catch { return "starting"; }
    }, { timeout: 15000 }).toBe("ready");
  }

  async attach(withManager = false) {
    const { distPath, wsPort, sessionToken } = this.session();
    let dir = distPath;
    if (withManager) {
      const { createReloadManagerExtension } = await import("../../packages/plugins/rsbuild-plugin-extension-hmr/dist/index.js");
      dir += "," + await createReloadManagerExtension(wsPort, distPath, "chrome", sessionToken);
    }
    this.browser = await chromium.launchPersistentContext(join(this.root, "profile"), {
      channel: "chromium", headless: true, ignoreDefaultArgs: ["--disable-extensions"],
      args: [`--disable-extensions-except=${dir}`, `--load-extension=${dir}`],
    });
    const page = await this.browser.newPage();
    await page.route("https://fixture.test/**", route => route.fulfill({
      contentType: "text/html", body: "<main id='status'>waiting</main>",
    }));
    await page.goto("https://fixture.test/");
    await expect.poll(async () => (await this.call("get_session")).browserAttached).toBe(true);
    return page;
  }

  async rpc(method: string, params = {}) {
    const notification = method.startsWith("notifications/");
    const id = ++this.sequence;
    const res = await fetch(this.session().mcpUrl, {
      method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id: notification ? undefined : id, method, params }),
      signal: AbortSignal.timeout(12000),
    });
    if (notification) {
      expect(res.status).toBe(202);
      expect(await res.text()).toBe("");
      return;
    }
    expect(res.status).toBe(200);
    const response = await res.json();
    expect(response).toMatchObject({ jsonrpc: "2.0", id });
    expect(response.error).toBeUndefined();
    return response.result;
  }

  async call(name: string, args = {}) {
    const result = await this.rpc("tools/call", { name, arguments: args });
    if (result.isError) throw new Error(result.content[0].text);
    return JSON.parse(result.content[0].text);
  }

  async stop() {
    await this.browser?.close();
    const child = this.dev;
    if (!child || child.exitCode != null || child.signalCode != null) return;
    if (child.connected) child.send("shutdown");
    await new Promise<void>(done => {
      const timer = setTimeout(() => child.kill(), 5000);
      child.once("exit", () => { clearTimeout(timer); done(); });
    });
  }
}

export const test = base.extend<{ project: Project }>({
  project: async ({}, use) => {
    const project = new Project();
    try { await use(project); }
    finally {
      await project.stop();
      // Chromium can hold the working directory briefly after the CLI exits on Windows.
      await expect(async () => rmSync(project.root, { recursive: true, force: true })).toPass({ timeout: 8000 });
    }
  },
});
export { expect };
