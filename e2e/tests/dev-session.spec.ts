import { chromium, expect, test } from "@playwright/test";
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

for (const mcp of [false, true]) {
  test(`content logs survive config restarts ${mcp ? "with MCP" : "without MCP or a user background"}`, async () => {
    // Use the example's workspace dependencies without touching its config or build.
    const cwd = mkdtempSync(resolve("examples/addfox-with-react/.session-"));
    const write = (file: string, text: string) => writeFileSync(join(cwd, file), text);
    const config = (version: number) => write("addfox.config.ts", `
      export default { experiments: { mcp: true, cdp: false }, manifest: {
        name: "Session test", version: "0.0.${version}", manifest_version: 3,
        ${mcp ? "options_ui: { open_in_tab: true }," : ""}
        content_scripts: [{ matches: ["https://smoke.test/*"] }],
        content_security_policy: { extension_pages: "script-src 'self'; object-src 'self'; connect-src 'self'" }
      } };
    `);
    const start = (...args: string[]) => spawn(process.execPath,
      [resolve("packages/addfox/bin/addfox.mjs"), ...args],
      { cwd, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    const session = () => {
      try {
        return JSON.parse(readFileSync(join(cwd, ".addfox/session.json"), "utf8"));
      } catch {
        return undefined;
      }
    };
    mkdirSync(join(cwd, "app"));
    write("package.json", '{"name":"session-test","type":"module"}');
    if (mcp) {
      write("app/background.ts", "export {};");
      mkdirSync(join(cwd, "app/options"));
      write("app/options/index.html", "<!doctype html><html><body>Options</body></html>");
      write("app/options/index.ts", "console.log('Options loaded');");
    }
    write("app/content.ts", 'console.warn("relay-ok-" + location.pathname);');
    config(1);
    const dev = start("dev", "--no-open", ...(mcp ? [] : ["--no-mcp"]));
    dev.stdout.resume();
    dev.stderr.pipe(process.stderr, { end: false });
    let tail: ReturnType<typeof start> | undefined;
    let context: Awaited<ReturnType<typeof chromium.launchPersistentContext>> | undefined;
    try {
      await expect.poll(() => session()?.compileStatus, { timeout: 15000 }).toBe("ready");
      const first = session();
      expect(Boolean(first.mcpUrl)).toBe(mcp);
      let logs = "";
      tail = start("logs", "--follow", "--json", "--limit", "1");
      tail.stdout.on("data", data => { logs += data; });
      tail.stderr.pipe(process.stderr, { end: false });
      context = await chromium.launchPersistentContext(join(cwd, "profile"), {
        channel: "chromium", headless: true,
        args: [`--disable-extensions-except=${first.distPath}`, `--load-extension=${first.distPath}`],
      });
      const page = await context.newPage();
      if (mcp) {
        // #44: the first Rsbuild socket must receive data without a localhost retry.
        const worker = context.serviceWorkers()[0] ?? await context.waitForEvent("serviceworker");
        const id = new URL(worker.url()).hostname;
        const attempts: string[] = [];
        let received = false;
        page.on("websocket", socket => {
          const url = new URL(socket.url());
          if (url.pathname !== "/rsbuild-hmr") return;
          attempts.push(url.hostname);
          if (attempts.length === 1) socket.once("framereceived", () => { received = true; });
        });
        await page.goto(`chrome-extension://${id}/options/index.html`);
        await expect.poll(() => attempts.length).toBeGreaterThan(0);
        await expect.poll(() => received).toBe(true);
        expect(attempts).toEqual(["127.0.0.1"]);
      }
      await page.route("https://smoke.test/**", route =>
        route.fulfill({ contentType: "text/html", body: "<p>Test</p>" }));
      for (const path of ["one", "two"]) {
        await page.goto("https://smoke.test/" + path);
        await expect.poll(() => logs, { timeout: 10000 }).toContain("relay-ok-/" + path);
        if (path === "one") {
          config(2);
          await expect.poll(() => session()?.buildId, { timeout: 15000 }).toBeGreaterThan(first.buildId);
          expect(session().sessionId).toBe(first.sessionId);
          expect(session().wsPort).toBe(first.wsPort);
        }
      }
    } finally {
      await context?.close();
      for (const child of [tail, dev]) {
        if (child && child.exitCode === null && child.signalCode === null) {
          await new Promise<void>(done => {
            child.once("exit", () => done());
            child.kill();
          });
        }
      }
      rmSync(cwd, { recursive: true, force: true, maxRetries: 5 });
    }
  });
}
