import { describe, expect, it, afterEach } from "@rstest/core";
import { WebSocket } from "ws";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  startWebSocketServer,
  closeWebSocketServer,
  getEventStore,
  getWebSocketPort,
  setCurrentBuildId,
  isBrowserAttached,
  sendControlCommand,
  notifyReload,
} from "../src/index.ts";

describe("HMR WebSocket unified event stream & control channel", () => {
  let port = 0;
  let tempDir: string | null = null;

  afterEach(async () => {
    closeWebSocketServer();
    if (tempDir) {
      rmSync(tempDir, { recursive: true, force: true });
      tempDir = null;
    }
  });

  async function bootServer(sessionToken?: string): Promise<number> {
    tempDir = mkdtempSync(join(tmpdir(), "addfox-ws-events-"));
    await startWebSocketServer(0, performance.now(), { debug: true, root: tempDir, outputRoot: ".addfox", sessionToken }, "full");
    port = getWebSocketPort() ?? 0;
    return port;
  }

  function openWs(url: string, protocols?: string[]): Promise<WebSocket> {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(url, protocols);
      ws.once("open", () => resolve(ws));
      ws.once("error", reject);
    });
  }

  it("preserves the running session on rebuild and replaces it on a new session", async () => {
    const opts = { sessionId: "first", sessionToken: "first-token" };
    await startWebSocketServer(0, undefined, opts);
    const p = getWebSocketPort()!;
    const store = getEventStore();
    expect(store.sessionId).toBe("first");
    await startWebSocketServer(p, undefined, { ...opts, debug: true });
    expect(getEventStore()).toBe(store);
    const url = `ws://127.0.0.1:${p}`;
    const old = await openWs(url, ["addfox", opts.sessionToken]);
    old.close();
    await startWebSocketServer(p, undefined, { sessionId: "second", sessionToken: "next-token" });
    await expect(openWs(url, ["addfox", opts.sessionToken])).rejects.toThrow();
    const current = await openWs(url, ["addfox", "next-token"]);
    current.close();
  });

  it("ingests batched probe events over WS and HTTP with seq/buildId", async () => {
    const p = await bootServer();
    setCurrentBuildId(3);
    const store = getEventStore();

    const ws = new WebSocket(`ws://127.0.0.1:${p}`);
    await new Promise<void>((resolve, reject) => {
      ws.once("open", () => resolve());
      ws.once("error", reject);
    });
    ws.send(JSON.stringify({ type: "addfox-hello", name: "reload-manager" }));
    ws.send(
      JSON.stringify({
        type: "addfox-events",
        events: [
          { kind: "console", level: "warn", context: "background", message: "deprecated API" },
          { kind: "network", context: "content", message: "HTTP 500", url: "https://api.test/x", status: 500 },
        ],
      })
    );
    await new Promise((r) => setTimeout(r, 80));
    expect(isBrowserAttached()).toBe(true);
    expect(store.getCounts(3).byLevel.warn).toBe(1);
    expect(store.getCounts(3).byKind.network).toBe(1);

    const httpRes = await fetch(`http://127.0.0.1:${p}/addfox-events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "addfox-events",
        events: [{ kind: "console", level: "log", context: "popup", message: "popup mounted" }],
      }),
    });
    expect(httpRes.status).toBe(204);
    expect(store.getCounts(3).byKind.console).toBe(2);
    ws.close();
    await new Promise((r) => setTimeout(r, 50));
    expect(isBrowserAttached()).toBe(false);
  });

  it("accepts control frames and runtime events on default dev server without requiring a mode flag", async () => {
    const p = await bootServer();
    const ws = await openWs(`ws://127.0.0.1:${p}`);
    ws.send(JSON.stringify({ type: "addfox-target-hello", extensionId: "ext-default" }));
    ws.send(JSON.stringify({ type: "addfox-events", events: [{ kind: "error", context: "popup", message: "unified-error" }] }));
    await new Promise((r) => setTimeout(r, 80));
    expect(isBrowserAttached()).toBe(true);
    expect(getEventStore().getCounts().total).toBe(1);
    expect(getEventStore().getCounts().byLevel.error).toBe(1);
    ws.close();
  });

  it("enforces session token on WS handshake, HTTP ingestion, and control ACKs when configured", async () => {
    const token = "secret-session-token";
    const p = await bootServer(token);

    await new Promise<void>((resolve) => {
      const badWs = new WebSocket(`ws://127.0.0.1:${p}`);
      badWs.on("error", () => resolve());
      badWs.on("open", () => { badWs.close(); resolve(); });
    });
    expect(isBrowserAttached()).toBe(false);

    const badHttp = await fetch(`http://127.0.0.1:${p}/addfox-events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "addfox-events", events: [{ kind: "error", message: "spoofed" }] }),
    });
    expect(badHttp.status).toBe(403);

    const ws = await openWs(`ws://127.0.0.1:${p}`, ["addfox", token]);
    ws.on("message", (data) => {
      const text = String(data);
      if (text.startsWith("{")) {
        const cmd = JSON.parse(text);
        if (cmd.type === "addfox-control") {
          ws.send(JSON.stringify({ type: "addfox-ack", actionId: cmd.actionId, ok: true, data: { reloaded: true }, token }));
        }
      }
    });
    ws.send(JSON.stringify({ type: "addfox-target-hello", extensionId: "ext-secure", token }));
    const okHttp = await fetch(`http://127.0.0.1:${p}/addfox-events`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-addfox-token": token },
      body: JSON.stringify({ type: "addfox-events", token, events: [{ kind: "error", context: "background", message: "authorized" }] }),
    });
    expect(okHttp.status).toBe(204);
    await new Promise((r) => setTimeout(r, 60));
    expect(isBrowserAttached()).toBe(true);

    const acked = await sendControlCommand({ action: "reload", reloadKind: "reload-extension" });
    expect(acked).toMatchObject({ ok: true, data: { reloaded: true } });
    expect(getEventStore().getCounts().total).toBe(1);
    ws.close();
  });

  it("deduplicates repeated error frames within 100ms through the single ingestion path", async () => {
    const p = await bootServer();
    await fetch(`http://127.0.0.1:${p}/addfox-error`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entry: "content", type: "error", message: "same-boom", time: Date.now() }),
    });
    await fetch(`http://127.0.0.1:${p}/addfox-error`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entry: "content", type: "error", message: "same-boom", time: Date.now() }),
    });
    expect(getEventStore().getCounts().byLevel.error).toBe(1);
  });

  it("routes toggle reloads to reload-manager even when background target is connected, and rejects web origins", async () => {
    const p = await bootServer();
    const received: string[] = [];
    const manager = new WebSocket(`ws://127.0.0.1:${p}`);
    await new Promise<void>((r) => manager.once("open", () => r()));
    manager.on("message", (data) => {
      const text = String(data);
      received.push(text);
      if (text.startsWith("{")) {
        const cmd = JSON.parse(text);
        manager.send(JSON.stringify({ type: "addfox-ack", actionId: cmd.actionId, ok: true, data: { toggled: true } }));
      }
    });
    manager.send(JSON.stringify({ type: "addfox-hello", name: "reload-manager" }));

    const bg = new WebSocket(`ws://127.0.0.1:${p}`);
    await new Promise<void>((r) => bg.once("open", () => r()));
    bg.on("message", (data) => {
      const text = String(data);
      received.push(text);
      if (text.startsWith("{")) {
        const cmd = JSON.parse(text);
        bg.send(JSON.stringify({ type: "addfox-ack", actionId: cmd.actionId, ok: true, data: { reloaded: true } }));
      }
    });
    bg.send(JSON.stringify({ type: "addfox-target-hello", extensionId: "ext-1" }));
    await new Promise((r) => setTimeout(r, 60));

    const toggleResult = await sendControlCommand({ action: "reload", reloadKind: "toggle-extension" });
    expect(toggleResult).toMatchObject({ ok: true, data: { toggled: true } });
    expect(received.filter((m) => m !== "connected")).toHaveLength(1);
    expect(received).not.toContain("toggle-extension");

    notifyReload("toggle-extension");
    const directReload = await sendControlCommand({ action: "reload", reloadKind: "reload-extension" });
    expect(directReload).toMatchObject({ ok: true, data: { reloaded: true } });
    const barrier = await sendControlCommand({ action: "reload", reloadKind: "toggle-extension" });
    expect(barrier.ok).toBe(true);
    expect(received.filter(m => m === "toggle-extension")).toHaveLength(1);

    const httpForbidden = await fetch(`http://127.0.0.1:${p}/addfox-events`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://evil.example" },
      body: JSON.stringify({ type: "addfox-events", events: [{ kind: "error", message: "spoofed" }] }),
    });
    expect(httpForbidden.status).toBe(403);
    expect(getEventStore().getCounts().total).toBe(0);

    await new Promise<void>((resolve) => {
      const badWs = new WebSocket(`ws://127.0.0.1:${p}`, { origin: "http://evil.example" });
      badWs.on("error", () => resolve());
      badWs.on("open", () => { badWs.close(); resolve(); });
    });
    manager.close();
    bg.close();
  });

  it("resolves control commands via reload-manager ACK and handles unattached/timeout cases", async () => {
    const p = await bootServer();
    const unattached = await sendControlCommand({ action: "inspect_storage", area: "local" });
    expect(unattached.ok).toBe(false);
    expect(unattached.error).toMatch(/not attached/);

    const ws = new WebSocket(`ws://127.0.0.1:${p}`);
    await new Promise<void>((resolve) => ws.once("open", () => resolve()));
    ws.on("message", (data) => {
      const msg = JSON.parse(String(data));
      if (msg.type === "addfox-control" && msg.action === "inspect_storage") {
        ws.send(JSON.stringify({ type: "addfox-ack", actionId: msg.actionId, ok: true, data: { theme: "dark" } }));
      }
    });
    ws.send(JSON.stringify({ type: "addfox-target-hello", extensionId: "test-ext" }));
    await new Promise((r) => setTimeout(r, 50));

    const acked = await sendControlCommand({ action: "inspect_storage", area: "sync" });
    expect(acked).toMatchObject({ ok: true, data: { theme: "dark" } });

    const timedOut = await sendControlCommand({ action: "inspect_dom", selector: "body" }, 60);
    expect(timedOut.ok).toBe(false);
    expect(timedOut.error).toMatch(/timed out/);
    ws.close();
  });
});
