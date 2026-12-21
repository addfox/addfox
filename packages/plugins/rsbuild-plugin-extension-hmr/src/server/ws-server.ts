import { createServer } from "node:http";
import { join } from "node:path";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { WebSocketServer, WebSocket } from "ws";
import {
  logDone,
  logDoneTimed,
  writeExtensionErrorBlock,
  isVerboseLogEnabled,
  createRuntimeEventStore,
  getEventLogPath,
  type RuntimeEventStore,
  type RuntimeEventInput,
  type ControlCommand,
  type ControlResult,
} from "@addfox/common";
import { detectFrontendFramework } from "@addfox/core";
import type { ReloadKind } from "../hmr/scope";

let wsServer: WebSocketServer | null = null;
let httpServer: ReturnType<typeof createServer> | null = null;

/** Stored when startWebSocketServer is called with debug opts; used by error handler. */
let debugServerOpts: DebugServerOpts | null = null;
let sharedEventStore: RuntimeEventStore | null = null;
let currentBuildId = 0;
const attachedClients = new Set<WebSocket>();
const targetClients = new Set<WebSocket>();
const pendingControls = new Map<
  string,
  { resolve: (result: ControlResult) => void; timer: ReturnType<typeof setTimeout> }
>();

const MAX_RUNTIME_ERRORS = 100;
const runtimeErrors: ExtensionErrorPayload[] = [];

function getOrCreateEventStore(opts?: DebugServerOpts | null): RuntimeEventStore {
  if (sharedEventStore) return sharedEventStore;
  sharedEventStore = createRuntimeEventStore({
    sessionId: opts?.sessionId ?? randomUUID(),
    logFilePath: opts?.root ? getEventLogPath(opts.root, opts.outputRoot ?? ".addfox") : undefined,
  });
  return sharedEventStore;
}

export function getEventStore(opts?: DebugServerOpts | null): RuntimeEventStore {
  return getOrCreateEventStore(opts ?? debugServerOpts);
}

export function setCurrentBuildId(buildId: number): void {
  currentBuildId = buildId;
}

export function getCurrentBuildId(): number {
  return currentBuildId;
}

export function getWebSocketPort(): number | null {
  const addr = httpServer?.address();
  return typeof addr === "object" && addr ? addr.port : null;
}

export function isBrowserAttached(): boolean {
  return attachedClients.size > 0 || targetClients.size > 0;
}

export async function sendControlCommand(
  command: Omit<ControlCommand, "actionId">,
  timeoutMs = 4000
): Promise<ControlResult> {
  const actionId = randomUUID();
  const geckoReload = command.action === "reload" && firefoxReloadHandler;
  if (geckoReload) {
    try {
      await geckoReload();
    } catch (err) {
      return { actionId, ok: false, error: err instanceof Error ? err.message : String(err) };
    }
    if (command.reloadKind !== "toggle-extension-refresh-page") {
      return { actionId, ok: true, data: { reloaded: true } };
    }
  }
  const directTarget = Array.from(targetClients).find((ws) => ws.readyState === WebSocket.OPEN);
  const managerTarget = Array.from(attachedClients).find((ws) => ws.readyState === WebSocket.OPEN);
  const isToggleReload = command.action === "reload" && command.reloadKind?.startsWith("toggle-");
  // Background handles reload-extension directly; manifest/permission toggle reloads require reload-manager.
  const target =
    command.action === "reload"
      ? isToggleReload
        ? managerTarget
        : (directTarget ?? managerTarget)
      : directTarget;
  if (!target) {
    return Promise.resolve({
      actionId,
      ok: false,
      error: isToggleReload ? "Reload manager is not attached" : "Browser session is not attached",
    });
  }
  return new Promise<ControlResult>((resolve) => {
    const timer = setTimeout(() => {
      pendingControls.delete(actionId);
      resolve({ actionId, ok: false, error: `Control action ${command.action} timed out` });
    }, timeoutMs);
    pendingControls.set(actionId, { resolve, timer });
    target.send(JSON.stringify({ type: "addfox-control", actionId, ...command, alreadyReloaded: geckoReload ? true : undefined }), (err) => {
      if (err) {
        clearTimeout(timer);
        pendingControls.delete(actionId);
        resolve({ actionId, ok: false, error: err.message });
      }
    });
  });
}

/** Return captured runtime errors (optionally filtered by entry name). */
export function getRuntimeErrors(entry?: string): ExtensionErrorPayload[] {
  if (!entry) return [...runtimeErrors];
  const target = entry.trim().toLowerCase();
  return runtimeErrors.filter((e) => (e.entry ?? "").trim().toLowerCase() === target);
}

/** Clear all captured runtime errors from memory. */
export function clearRuntimeErrors(): void {
  runtimeErrors.length = 0;
  sharedEventStore?.clear();
}

function recordRuntimeError(payload: ExtensionErrorPayload): void {
  runtimeErrors.push({
    ...payload,
    time: payload.time ?? Date.now(),
  });
  if (runtimeErrors.length > MAX_RUNTIME_ERRORS) {
    runtimeErrors.splice(0, runtimeErrors.length - MAX_RUNTIME_ERRORS);
  }
}

let lastErrorSignature = "";
let lastErrorAt = 0;

function ingestProbeEvents(events: RuntimeEventInput[]): void {
  if (!Array.isArray(events) || events.length === 0) return;
  const store = getOrCreateEventStore(debugServerOpts);
  // Browsers fire both addEventListener("error"/"unhandledrejection") and the on* property
  // fallback used for Firefox sandboxes; collapse identical errors fired in the same tick.
  const now = Date.now();
  const deduped = events.filter((event) => {
    if (event.kind !== "error" && event.kind) return true;
    const signature = `${event.context ?? ""}:${event.message ?? ""}`;
    if (signature === lastErrorSignature && now - lastErrorAt < 100) return false;
    lastErrorSignature = signature;
    lastErrorAt = now;
    return true;
  });
  if (deduped.length === 0) return;
  store.ingest(deduped, currentBuildId);
  for (const event of deduped) {
    if (event.kind === "error" || !event.kind) {
      const payload: ExtensionErrorPayload = {
        entry: event.context,
        type: event.kind ?? "error",
        message: event.message,
        stack: event.stack,
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
        time: event.timestamp,
      };
      recordRuntimeError(payload);
      logExtensionErrorToTerminal(payload, debugServerOpts);
      if (debugServerOpts?.debug && debugServerOpts.root && debugServerOpts.outputRoot) {
        writeErrorMdAsync(debugServerOpts.root, debugServerOpts.outputRoot, payload);
      }
    }
  }
}

function isValidSessionToken(token: unknown): boolean {
  const expected = debugServerOpts?.sessionToken;
  if (!expected) return true;
  return token === expected;
}

function handleSocketMessage(ws: WebSocket, data: Buffer): void {
  const text = data.toString("utf-8");
  if (text.startsWith("{")) {
    try {
      const msg = JSON.parse(text) as {
        type?: string;
        token?: unknown;
        events?: RuntimeEventInput[];
        actionId?: string;
        ok?: boolean;
        data?: unknown;
        error?: string;
      };
      if (msg.type === "addfox-hello") {
        if (!isValidSessionToken(msg.token)) return;
        attachedClients.add(ws);
        return;
      }
      if (msg.type === "addfox-target-hello") {
        if (!isValidSessionToken(msg.token)) return;
        targetClients.add(ws);
        return;
      }
      if (msg.type === "addfox-find-tab") {
        if (!isValidSessionToken(msg.token)) return;
        const manager = Array.from(attachedClients).find((client) => client.readyState === WebSocket.OPEN);
        if (manager) manager.send(text);
        return;
      }
      if (msg.type === "addfox-events" && Array.isArray(msg.events)) {
        if (!isValidSessionToken(msg.token)) return;
        ingestProbeEvents(msg.events);
        return;
      }
      if (msg.type === "addfox-ack" && typeof msg.actionId === "string") {
        if (!isValidSessionToken(msg.token)) return;
        const pending = pendingControls.get(msg.actionId);
        if (pending) {
          clearTimeout(pending.timer);
          pendingControls.delete(msg.actionId);
          pending.resolve({
            actionId: msg.actionId,
            ok: Boolean(msg.ok),
            data: msg.data,
            error: msg.error,
          });
        }
      }
    } catch {
      // Ignore malformed frames
    }
    return;
  }
  if (text === "firefox-reload-addon") {
    if (firefoxReloadHandler) {
      firefoxReloadHandler().catch((err: Error) => {
        logDone("Firefox RDP reload failed:", err.message);
      });
    }
  }
}

/** Handler for Firefox addon reload via RDP (set by CLI). */
let firefoxReloadHandler: (() => Promise<void>) | null = null;

/** Register a handler that reloads a Firefox temporary addon via RDP when reload manager requests it. */
export function setFirefoxReloadHandler(handler: (() => Promise<void>) | null): void {
  firefoxReloadHandler = handler;
}

/** `full`: WebSocket + HTTP (reload + /addfox-error). `httpOnly`: HTTP only for monitor errors (Firefox / debug without Chromium reload). */
export type WsServerMode = "full" | "httpOnly";

export type ExtensionErrorPayload = {
  entry?: string;
  type?: string;
  message?: string;
  stack?: string;
  filename?: string;
  lineno?: number;
  colno?: number;
  time?: number;
};

export type DebugServerOpts = {
  debug?: boolean;
  root?: string;
  outputRoot?: string;
  distPath?: string;
  sessionId?: string;
  sessionToken?: string;
};

function isWebPageOrigin(origin: string | undefined): boolean {
  return Boolean(origin && /^https?:\/\//i.test(origin));
}

function getBundlerLine(): string {
  return "bundler: rsbuild";
}

function getFrameworkLine(root: string | undefined): string {
  const name = root ? detectFrontendFramework(root) : "Vanilla";
  return `front-end-framework: ${name}`;
}

export function buildExtensionErrorLines(
  payload: ExtensionErrorPayload,
  opts?: DebugServerOpts | null
): string[] {
  const entry = typeof payload.entry === "string" && payload.entry.trim() ? payload.entry.trim() : "unknown";
  const errorType = typeof payload.type === "string" && payload.type.trim() ? payload.type.trim() : "error";
  const timeStr =
    payload.time != null && Number.isFinite(Number(payload.time))
      ? new Date(Number(payload.time)).toLocaleString()
      : new Date().toLocaleString();
  const message = payload.message != null ? String(payload.message) : "Unknown error";
  const stack = payload.stack && String(payload.stack).trim() ? String(payload.stack).trim() : "";
  const filename = payload.filename ? String(payload.filename) : "";
  const lineno = payload.lineno != null && Number.isFinite(Number(payload.lineno)) ? Number(payload.lineno) : undefined;
  const colno = payload.colno != null && Number.isFinite(Number(payload.colno)) ? payload.colno : undefined;
  const loc = filename ? (filename + (lineno != null ? `:${lineno}` : "") + (colno != null ? `:${colno}` : "")) : "";
  const aiPromptLines = buildAiPromptForExtensionRuntimeError().split("\n");
  const lines: string[] = [
    ...aiPromptLines,
    "--- Addfox extension error ---",
    getBundlerLine(),
    getFrameworkLine(opts?.root),
    `entry: ${entry}`,
    `type: ${errorType}`,
    `time: ${timeStr}`,
    `message: ${message}`,
  ];
  if (loc) lines.push(`location: ${loc}`);
  if (stack) lines.push("stack:", ...stack.split("\n"));
  lines.push("---------------------------");
  return lines;
}

function logExtensionErrorToTerminal(payload: ExtensionErrorPayload, opts: DebugServerOpts | null): void {
  writeExtensionErrorBlock(opts?.debug
    ? buildExtensionErrorLines(payload, opts)
    : [`[${payload.entry ?? "unknown"}] ${payload.message ?? "Unknown error"}`]);
}

function buildErrorMarkdown(payload: ExtensionErrorPayload, root?: string): string {
  const entry = typeof payload.entry === "string" && payload.entry.trim() ? payload.entry.trim() : "unknown";
  const errorType = typeof payload.type === "string" && payload.type.trim() ? payload.type.trim() : "error";
  const timeStr =
    payload.time != null && Number.isFinite(Number(payload.time))
      ? new Date(Number(payload.time)).toLocaleString()
      : new Date().toLocaleString();
  const message = payload.message != null ? String(payload.message) : "Unknown error";
  const stack = payload.stack && String(payload.stack).trim() ? String(payload.stack).trim() : "";
  const filename = payload.filename ? String(payload.filename) : "";
  const lineno = payload.lineno != null && Number.isFinite(Number(payload.lineno)) ? payload.lineno : undefined;
  const colno = payload.colno != null && Number.isFinite(Number(payload.colno)) ? payload.colno : undefined;
  const loc = filename ? (filename + (lineno != null ? `:${lineno}` : "") + (colno != null ? `:${colno}` : "")) : "";
  const frameworkName = root ? detectFrontendFramework(root) : "Vanilla";

  // Keep markdown output stable: terminal gets the new AI prompt, but error.md keeps the original ai_context.
  const aiContext = [
    "---",
    "ai_context: addfox_extension_error_report",
    "description: Runtime error from the browser extension",
    "when_to_use:",
    "  - User reports extension not working / crashes",
    "  - Console errors in extension context",
    "  - Entry-specific failures (popup/background/content errors)",
    "  - Errors after successful build (runtime vs build issues)",
    "structure:",
    "  - Error summary: entry, type, message, location",
    "  - Build context: bundler and framework info",
    "  - Stack trace: Full error stack for debugging",
    "related_files:",
    "  - llms.txt: Project AI guide (read first if new to project)",
    "  - meta.md: Entry configurations and build outputs",
    "note: This file is cleared on dev server restart",
    "---",
  ].join("\n");

  const summary = [
    "## Error Summary",
    "",
    "| Field | Value |",
    "|-------|-------|",
    `| Entry | \`${entry}\` |`,
    `| Type | \`${errorType}\` |`,
    `| Time | ${timeStr} |`,
    `| Message | ${message} |`,
  ];

  if (loc) {
    summary.push(`| Location | \`${loc}\` |`);
  }

  summary.push("", "## Build Context", "", `- **Bundler**: rsbuild`, `- **Framework**: ${frameworkName}`);

  const parts: string[] = [aiContext, "", ...summary];

  if (stack) {
    parts.push("", "## Stack Trace", "", "```", stack, "```");
  }

  return parts.join("\n");
}

export function buildAiPromptForExtensionRuntimeError(): string {
  // Intentionally kept as a single string block so downstream AI tools
  // can treat it as a "prompt" with minimal parsing.
  return [
    "--- BEGIN AI PROMPT ---",
    "You are a frontend and browser extension development expert, proficient with the Addfox framework.",
    "This is an Addfox-based browser extension runtime error (MV3).",
    "",
    "Before proposing fixes:",
    "1) Read `.addfox/llms.txt` first.",
    "2) Apply the `addfox-debugging` skills to analyze this report (and `.addfox/error.md` / `.addfox/meta.md` if available).",
    "--- END AI PROMPT ---",
  ].join("\n");
}

function getErrorMdPath(root: string, outputRoot: string): string {
  return join(root, outputRoot, "error.md");
}

function deleteErrorMdOnStart(root: string, outputRoot: string): void {
  const path = getErrorMdPath(root, outputRoot);
  if (!existsSync(path)) return;
  unlink(path).catch(() => {});
}

function writeErrorMdAsync(
  root: string,
  outputRoot: string,
  payload: ExtensionErrorPayload
): void {
  const dir = join(root, outputRoot);
  const path = getErrorMdPath(root, outputRoot);
  const content = buildErrorMarkdown(payload, root);
  queueMicrotask(async () => {
    try {
      await mkdir(dir, { recursive: true });
      await writeFile(path, content, "utf-8");
    } catch {
      /* ignore */
    }
  });
}

function handleHttpRequest(
  req: import("node:http").IncomingMessage,
  res: import("node:http").ServerResponse
): void {
  // Allow extension pages (chrome-extension:// / moz-extension://) to post errors.
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, x-addfox-token");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  if (req.method === "OPTIONS" && (req.url === "/addfox-error" || req.url === "/addfox-events")) {
    res.writeHead(204).end();
    return;
  }
  if (req.method === "POST" && (req.url === "/addfox-error" || req.url === "/addfox-events")) {
    let body = "";
    req.setEncoding("utf8");
    req.on("data", (chunk: string) => { body += chunk; });
    req.on("end", () => {
      const headerToken = req.headers["x-addfox-token"];
      if (isWebPageOrigin(req.headers.origin) || (debugServerOpts?.sessionToken && !isValidSessionToken(headerToken))) {
        res.writeHead(403).end();
        return;
      }
      try {
        const parsed = JSON.parse(body) as ExtensionErrorPayload & { type?: string; token?: unknown; events?: RuntimeEventInput[] };
        if (!isValidSessionToken(parsed?.token ?? headerToken)) {
          res.writeHead(403).end();
          return;
        }
        if (parsed?.type === "addfox-events" && Array.isArray(parsed.events)) {
          ingestProbeEvents(parsed.events);
        } else if (parsed && (parsed.entry != null || parsed.message != null)) {
          ingestProbeEvents([
            {
              kind: "error",
              level: "error",
              context: parsed.entry,
              message: parsed.message ?? "Unknown error",
              stack: parsed.stack,
              filename: parsed.filename,
              lineno: parsed.lineno,
              colno: parsed.colno,
              timestamp: parsed.time,
            },
          ]);
        }
      } catch { /* ignore */ }
      res.writeHead(204).end();
    });
    return;
  }
  res.writeHead(404).end();
}

function bindHttpListen(
  server: ReturnType<typeof createServer>,
  port: number
): Promise<void> {
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => {
      server.off("error", reject);
      resolve();
    });
  });
}

async function startHttpServerOnly(
  port: number,
  startTime: number,
  opts: DebugServerOpts | null
): Promise<void> {
  debugServerOpts = opts ?? null;
  clearRuntimeErrors();
  if (opts?.debug && opts.root && opts.outputRoot) {
    deleteErrorMdOnStart(opts.root, opts.outputRoot);
  }
  const t0 = startTime;
  httpServer = createServer(handleHttpRequest);
  try {
    await bindHttpListen(httpServer, port);
  } catch (err) {
    httpServer.close();
    httpServer = null;
    throw err;
  }
  const ms = Math.round(performance.now() - t0);
  logDoneTimed("Addfox debug HTTP (errors): http://127.0.0.1:" + port + "/addfox-error", ms);
}

export async function startWebSocketServer(
  port: number,
  startTime?: number,
  opts?: DebugServerOpts,
  mode: WsServerMode = "full"
): Promise<WebSocketServer | null> {
  if (httpServer && opts?.sessionId) {
    const sameSession = debugServerOpts?.sessionId === opts.sessionId &&
      debugServerOpts.sessionToken === opts.sessionToken;
    if (!sameSession) {
      await sharedEventStore?.flush();
      closeWebSocketServer();
    } else if (Boolean(wsServer) !== (mode === "full") || (port !== 0 && port !== getWebSocketPort())) {
      closeTransport();
    } else {
      debugServerOpts = opts;
      return wsServer;
    }
  }
  if (mode === "httpOnly") {
    if (httpServer || wsServer) return null;
    await startHttpServerOnly(port, startTime ?? performance.now(), opts ?? null);
    return null;
  }
  if (wsServer) return wsServer;
  // If httpServer exists but wsServer is null, a previous launch failed mid-way
  // (e.g. port already in use). Clean up and retry so we don't return a dead server.
  if (httpServer) {
    closeWebSocketServer();
  }
  debugServerOpts = opts ?? null;
  clearRuntimeErrors();
  if (opts?.debug && opts.root && opts.outputRoot) {
    deleteErrorMdOnStart(opts.root, opts.outputRoot);
  }
  const t0 = startTime ?? performance.now();
  httpServer = createServer(handleHttpRequest);
  try {
    await bindHttpListen(httpServer, port);
  } catch (err) {
    httpServer.close();
    httpServer = null;
    throw err;
  }
  const expectedToken = opts?.sessionToken;
  wsServer = new WebSocketServer({
    server: httpServer,
    verifyClient: (info: { origin: string; req: import("node:http").IncomingMessage }) => {
      if (isWebPageOrigin(info.origin)) return false;
      if (!expectedToken) return true;
      const protocols = info.req.headers["sec-websocket-protocol"];
      if (!protocols) return false;
      return protocols.split(",").map((p) => p.trim()).includes(expectedToken);
    },
    handleProtocols: (protocols: Set<string>) => (protocols.has("addfox") ? "addfox" : false),
  });
  wsServer.on("connection", (ws: WebSocket) => {
    if (ws.readyState === WebSocket.OPEN) ws.send("connected");
    ws.on("message", (data: Buffer) => handleSocketMessage(ws, data));
    ws.on("close", () => {
      attachedClients.delete(ws);
      targetClients.delete(ws);
    });
    ws.on("error", () => {
      attachedClients.delete(ws);
      targetClients.delete(ws);
    });
  });
  // Step timing hidden by default; ADDFOX_VERBOSE=1 re-enables for troubleshooting
  if (isVerboseLogEnabled()) {
    const ms = Math.round(performance.now() - t0);
    logDoneTimed("Hot reload WebSocket: ws://127.0.0.1:" + port, ms);
  }
  return wsServer;
}

export type { ReloadKind } from "../hmr/scope";

export function notifyReload(kind: ReloadKind): void {
  if (!wsServer) return;
  // A manager toggle already restarts the background. A simultaneous runtime.reload()
  // would race the disable/enable sequence. Keep the direct fallback for --no-open.
  const manager = kind !== "reload-extension"
    ? Array.from(attachedClients).find(client => client.readyState === WebSocket.OPEN)
    : undefined;
  if (manager) {
    manager.send(kind);
  } else {
    wsServer.clients.forEach((client: WebSocket) => {
      if (client.readyState === WebSocket.OPEN) client.send(kind);
    });
  }
  logDone("hotreload success", kind, new Date().toLocaleString());
}

export function closeWebSocketServer(): void {
  debugServerOpts = null;
  firefoxReloadHandler = null;
  clearRuntimeErrors();
  void sharedEventStore?.close();
  sharedEventStore = null;
  currentBuildId = 0;
  lastErrorSignature = "";
  lastErrorAt = 0;
  closeTransport();
}

function closeTransport(): void {
  for (const pending of pendingControls.values()) {
    clearTimeout(pending.timer);
    pending.resolve({ actionId: "", ok: false, error: "Dev server closed" });
  }
  pendingControls.clear();
  attachedClients.clear();
  targetClients.clear();
  if (wsServer) {
    for (const client of wsServer.clients) client.terminate();
    wsServer.close();
    wsServer = null;
  }
  if (httpServer) {
    httpServer.close();
    httpServer = null;
  }
}
