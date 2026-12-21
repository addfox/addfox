import { wrapBrowser, normalizeError, type BrowserLike } from "@addfox/common/browser";

type AddfoxMonitorOptions = {
  entry: string;
};

type RuntimeEventPayload = {
  kind?: "console" | "error" | "network";
  level?: "debug" | "log" | "info" | "warn" | "error";
  message: string;
  stack?: string;
  filename?: string;
  lineno?: number;
  colno?: number;
  url?: string;
  method?: string;
  status?: number;
  durationMs?: number;
  time?: number;
};

type ErrorPayload = RuntimeEventPayload & {
  type: "error" | "unhandledrejection";
  time: number;
};

const MAX_PROBE_EVENTS = 100;
const MAX_PROBE_BYTES = 64 * 1024;
const FLUSH_INTERVAL_MS = 500;
const eventQueue: Array<{ entry: string; event: RuntimeEventPayload }> = [];
let eventQueueBytes = 0;
let droppedProbeEvents = 0;
let flushTimer: ReturnType<typeof setTimeout> | null = null;

const SETUP_KEY = "__ADDFOX_MONITOR_SETUP__";
const WRAP_KEY = "__ADDFOX_LISTENER_WRAPPED__";
const RUNTIME_PROXY_SYMBOL = Symbol.for("addfox.runtime.proxy");
const ERROR_HANDLER_KEY = "__ADDFOX_SEND_ERROR__";

declare const chrome: {
  runtime?: {
    id?: string;
    sendMessage?: (msg: unknown) => unknown;
    reload?: () => void;
    getURL?: (path: string) => string;
    getManifest?: () => { action?: { default_popup?: string } };
    openOptionsPage?: () => Promise<void>;
    onMessage?: {
      addListener: (callback: (message: unknown, sender: unknown, sendResponse: (response?: unknown) => void) => boolean | void) => void;
    };
  };
  tabs?: {
    create: (props: { url: string }) => Promise<unknown>;
  };
  sidePanel?: { open: (options: { windowId: number }) => Promise<void> };
  windows?: { getCurrent: () => Promise<{ id?: number }> };
  storage?: Record<string, unknown>;
  action?: {
    openPopup?: () => Promise<void>;
  };
};
declare const browser: {
  runtime?: {
    sendMessage?: (msg: unknown) => unknown;
    reload?: () => void;
    onMessage?: {
      addListener: (callback: (message: unknown, sender: unknown, sendResponse: (response?: unknown) => void) => boolean | void) => void;
    };
  };
};

type RuntimeApi = {
  sendMessage?: (msg: unknown) => unknown;
  reload?: () => void;
  onMessage?: {
    addListener: (callback: (message: unknown, sender: unknown, sendResponse: (response?: unknown) => void) => boolean | void) => void;
  };
};

function getGlobalObj(): typeof globalThis {
  return typeof globalThis !== "undefined" ? globalThis : ({} as typeof globalThis);
}

function getExtensionRoot(): Record<string, unknown> | undefined {
  const g = getGlobalObj() as Record<string, unknown>;
  const chromeRoot = g["chrome"];
  if (isObjectLike(chromeRoot)) return chromeRoot as Record<string, unknown>;
  const browserRoot = g["browser"];
  if (isObjectLike(browserRoot)) return browserRoot as Record<string, unknown>;
  return undefined;
}

function getExtensionRuntime(): RuntimeApi | undefined {
  const root = getExtensionRoot();
  const runtime = root?.runtime;
  return isObjectLike(runtime) ? (runtime as RuntimeApi) : undefined;
}

let lastQueuedSignature = "";
let lastQueuedAt = 0;

function safeSendMessage(entry: string, payload: ErrorPayload): void {
  queueRuntimeEvent(entry, { ...payload, kind: "error", level: "error" });
}

function queueRuntimeEvent(entry: string, event: RuntimeEventPayload): void {
  if (!event.kind) event = { ...event, kind: "error", level: event.level ?? "error" };
  if (event.kind === "error") {
    const signature = `${entry}:${event.message}`;
    const now = Date.now();
    if (signature === lastQueuedSignature && now - lastQueuedAt < 100) return;
    lastQueuedSignature = signature;
    lastQueuedAt = now;
  }
  const size = (event.message?.length ?? 0) + (event.stack?.length ?? 0) + 96;
  eventQueue.push({ entry, event });
  eventQueueBytes += size;
  while (eventQueue.length > MAX_PROBE_EVENTS || (eventQueueBytes > MAX_PROBE_BYTES && eventQueue.length > 1)) {
    const removed = eventQueue.shift();
    if (removed) eventQueueBytes -= (removed.event.message?.length ?? 0) + (removed.event.stack?.length ?? 0) + 96;
    droppedProbeEvents += 1;
  }
  scheduleFlush();
}

let flushing = false;
function scheduleFlush(): void {
  if (flushing || flushTimer || !eventQueue.length) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    void flushRuntimeEvents();
  }, FLUSH_INTERVAL_MS);
}

type EventBatch = {
  events: Array<RuntimeEventPayload & { context: string; timestamp: number }>;
  dropped: number;
};

async function postEvents(batch: EventBatch): Promise<boolean> {
  const token = getSessionToken();
  const response = await fetch(`http://127.0.0.1:${getHmrWsPort()}/addfox-events`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { "x-addfox-token": token } : {}) },
    body: JSON.stringify({ type: "addfox-events", token, ...batch }),
    signal: AbortSignal.timeout(3000),
  });
  return response.ok;
}

async function deliverEvents(batch: EventBatch): Promise<boolean> {
  // Content scripts share the page's network origin. Relay through our extension.
  if (typeof location !== "undefined" && /^(https?|file):$/.test(location.protocol)) {
    const response = await getExtensionRuntime()?.sendMessage?.({
      __ADDFOX_DEBUG__: true, type: "addfox-content-events", batch,
    });
    return response === true;
  }
  return postEvents(batch);
}

async function flushRuntimeEvents(): Promise<void> {
  flushing = true;
  const batch = {
    events: eventQueue.splice(0).map(({ entry, event }) => ({ ...event, context: entry, timestamp: Date.now() })),
    dropped: droppedProbeEvents,
  };
  eventQueueBytes = 0;
  droppedProbeEvents = 0;
  try {
    // Only one in-flight batch. New events stay in the bounded queue during a restart.
    for (const delay of [0, 500, 1500, 3000]) {
      if (delay) await new Promise(resolve => setTimeout(resolve, delay));
      try {
        if (await deliverEvents(batch)) return;
      } catch {
        // A restarting extension or dev server may be temporarily unavailable.
      }
    }
    droppedProbeEvents += batch.dropped + batch.events.length;
  } finally {
    flushing = false;
    scheduleFlush();
  }
}

function safeFormatArg(arg: unknown): string {
  if (typeof arg === "string") return arg;
  if (arg instanceof Error) return arg.stack || `${arg.name}: ${arg.message}`;
  if (typeof arg === "undefined" || typeof arg === "function" || typeof arg === "symbol") return String(arg);
  try {
    const seen = new WeakSet<object>();
    const json = JSON.stringify(arg, (_key, value: unknown) => {
      if (typeof value === "object" && value !== null) {
        if (seen.has(value)) return "[Circular]";
        seen.add(value);
      }
      if (typeof value === "bigint" || typeof value === "function" || typeof value === "symbol") return String(value);
      return value;
    });
    return json ?? String(arg);
  } catch {
    return String(arg);
  }
}

function patchConsole(entry: string): void {
  const g = getGlobalObj() as Record<string, unknown>;
  const consoleObj = g.console as Record<string, unknown> | undefined;
  if (!consoleObj || (consoleObj as { __ADDFOX_CONSOLE_PATCHED__?: boolean }).__ADDFOX_CONSOLE_PATCHED__) return;
  (consoleObj as { __ADDFOX_CONSOLE_PATCHED__?: boolean }).__ADDFOX_CONSOLE_PATCHED__ = true;

  for (const method of ["debug", "log", "info", "warn", "error"] as const) {
    const original = consoleObj[method];
    if (typeof original !== "function") continue;
    consoleObj[method] = (...args: unknown[]) => {
      try {
        const first = args[0] as { __ADDFOX_DEBUG__?: boolean } | undefined;
        if (!first?.__ADDFOX_DEBUG__) {
          const message = args.map(safeFormatArg).join(" ").slice(0, 2048);
          queueRuntimeEvent(entry, {
            kind: "console",
            level: method,
            message: message || "(empty)",
          });
        }
      } catch {
        // never break host console
      }
      return (original as (...a: unknown[]) => unknown).apply(consoleObj, args);
    };
  }
}

function patchNetwork(entry: string): void {
  const g = getGlobalObj() as Record<string, unknown>;
  const originalFetch = g.fetch;
  if (typeof originalFetch === "function" && !(originalFetch as { __ADDFOX_FETCH_PATCHED__?: boolean }).__ADDFOX_FETCH_PATCHED__) {
    const wrappedFetch = async (input: unknown, init?: { method?: string }): Promise<unknown> => {
      const started = Date.now();
      const url =
        typeof input === "string"
          ? input
          : input && typeof input === "object" && "url" in input
            ? String((input as { url: unknown }).url)
            : String(input);
      const method = (init?.method ?? (input as { method?: string } | undefined)?.method ?? "GET").toUpperCase();
      if (url.includes("127.0.0.1:") && url.includes("/addfox-")) {
        return (originalFetch as (...a: unknown[]) => Promise<unknown>).call(g, input, init);
      }
      try {
        const res = (await (originalFetch as (...a: unknown[]) => Promise<unknown>).call(g, input, init)) as { ok?: boolean; status?: number };
        if (res && res.ok === false) {
          queueRuntimeEvent(entry, {
            kind: "network",
            level: "error",
            url: url.slice(0, 500),
            method,
            status: res.status,
            durationMs: Date.now() - started,
            message: `HTTP ${res.status ?? 0} ${method} ${url.slice(0, 300)}`,
          });
        }
        return res;
      } catch (err) {
        queueRuntimeEvent(entry, {
          kind: "network",
          level: "error",
          url: url.slice(0, 500),
          method,
          durationMs: Date.now() - started,
          message: `Network request failed: ${method} ${url.slice(0, 300)} (${err instanceof Error ? err.message : String(err)})`,
        });
        throw err;
      }
    };
    (wrappedFetch as { __ADDFOX_FETCH_PATCHED__?: boolean }).__ADDFOX_FETCH_PATCHED__ = true;
    g.fetch = wrappedFetch;
  }

  const XHR = g.XMLHttpRequest as (new () => Record<string, unknown>) | undefined;
  if (typeof XHR === "function" && !(XHR.prototype as { __ADDFOX_XHR_PATCHED__?: boolean })?.__ADDFOX_XHR_PATCHED__) {
    (XHR.prototype as { __ADDFOX_XHR_PATCHED__?: boolean }).__ADDFOX_XHR_PATCHED__ = true;
    const origOpen = XHR.prototype.open as ((...a: unknown[]) => unknown) | undefined;
    const origSend = XHR.prototype.send as ((...a: unknown[]) => unknown) | undefined;
    if (origOpen && origSend) {
      XHR.prototype.open = function (this: Record<string, unknown>, method: unknown, url: unknown, ...rest: unknown[]) {
        this.__addfoxMethod = String(method ?? "GET").toUpperCase();
        this.__addfoxUrl = String(url ?? "");
        return origOpen.call(this, method, url, ...rest);
      };
      XHR.prototype.send = function (this: Record<string, unknown>, ...args: unknown[]) {
        const started = Date.now();
        const report = (ok: boolean, status?: number) => {
          const url = String(this.__addfoxUrl ?? "");
          if (url.includes("127.0.0.1:") && url.includes("/addfox-")) return;
          if (!ok || (status ?? 0) >= 400 || status === 0) {
            queueRuntimeEvent(entry, {
              kind: "network",
              level: "error",
              url: url.slice(0, 500),
              method: String(this.__addfoxMethod ?? "GET"),
              status,
              durationMs: Date.now() - started,
              message: ok ? `HTTP ${status} ${this.__addfoxMethod} ${url.slice(0, 300)}` : `XHR network error ${this.__addfoxMethod} ${url.slice(0, 300)}`,
            });
          }
        };
        const addListener = this.addEventListener as ((type: string, cb: () => void) => void) | undefined;
        addListener?.call(this, "load", () => report(true, Number(this.status)));
        addListener?.call(this, "error", () => report(false));
        return origSend.apply(this, args);
      };
    }
  }
}

async function openSurface(surface?: string): Promise<void> {
  if (surface === "options" && chrome.runtime?.openOptionsPage) {
    await chrome.runtime.openOptionsPage();
  } else if (surface === "popup") {
    const path = chrome.runtime?.getManifest?.().action?.default_popup;
    if (chrome.action?.openPopup) await chrome.action.openPopup();
    else if (path && chrome.tabs && chrome.runtime?.getURL) {
      await chrome.tabs.create({ url: chrome.runtime.getURL(path) });
    } else throw new Error("Extension has no default_popup configured");
  } else if (surface === "sidepanel" && chrome.sidePanel?.open && chrome.windows?.getCurrent) {
    const { id } = await chrome.windows.getCurrent();
    if (id == null) throw new Error("No current browser window");
    await chrome.sidePanel.open({ windowId: id });
  } else {
    throw new Error(`Extension surface unavailable: ${surface}`);
  }
}

function registerControlHandlers(entry: string): void {
  const runtime = getExtensionRuntime();
  if (!runtime?.onMessage?.addListener) return;
  runtime.onMessage.addListener((raw: unknown, _sender: unknown, sendResponse: (res?: unknown) => void) => {
    const msg = raw as { type?: string; actionId?: string; action?: string; surface?: string; area?: string; keys?: unknown; items?: Record<string, unknown>; selector?: string } | null;
    if (!msg || msg.type !== "addfox-control" || !msg.actionId) return false;

    void (async () => {
      try {
        if (entry === "background" && msg.action === "open_surface") {
          await openSurface(msg.surface);
          sendResponse({ ok: true });
          return;
        }
        if (entry === "background" && msg.action === "inspect_storage") {
          const area = (chrome.storage as unknown as Record<string, { get: (k?: unknown) => Promise<Record<string, unknown>> }>)[msg.area ?? "local"];
          const data = await area.get(msg.keys);
          sendResponse({ ok: true, data });
          return;
        }
        if (entry === "background" && msg.action === "set_storage") {
          const area = (chrome.storage as unknown as Record<string, { set: (items: Record<string, unknown>) => Promise<void> }>)[msg.area ?? "local"];
          await area.set(msg.items ?? {});
          sendResponse({ ok: true });
          return;
        }
        if (entry === "background" && msg.action === "inspect_dom") {
          const recent = Array.from(contentTabs.entries()).sort((a, b) => b[1].lastSeen - a[1].lastSeen)[0];
          if (!recent) {
            sendResponse({ ok: false, error: "No content script tab reported yet" });
            return;
          }
          const tabsApi = chrome.tabs as unknown as { sendMessage: (id: number, m: unknown, cb: (r: unknown) => void) => void };
          tabsApi.sendMessage(recent[0], { type: "addfox-control", actionId: msg.actionId, action: "inspect_dom", selector: msg.selector }, (r) => sendResponse(r));
          return;
        }
        if (msg.action === "inspect_dom") {
          const selector = msg.selector || "body";
          const matches = Array.from(document.querySelectorAll(selector)).slice(0, 20);
          sendResponse({
            ok: true,
            data: {
              url: location.href,
              title: document.title,
              count: document.querySelectorAll(selector).length,
              html: matches.map((el) => el.outerHTML).join("\n").slice(0, 8192),
              text: matches.map((el) => el.textContent?.trim() ?? "").join("\n").slice(0, 4096),
            },
          });
          return;
        }
        sendResponse({ ok: false, error: `Unsupported action ${msg.action} in ${entry}` });
      } catch (err) {
        sendResponse({ ok: false, error: err instanceof Error ? err.message : String(err) });
      }
    })();
    return true;
  });
}

function sendListenerError(entry: string, err: { message: string; stack?: string; time: number }): void {
  safeSendMessage(entry, {
    type: "error",
    message: err.message,
    stack: err.stack,
    time: err.time,
  });
}

/** Check if message is from monitor itself (avoid infinite loop) */
function isMonitorInternal(firstArg: unknown): boolean {
  return (
    firstArg !== null &&
    typeof firstArg === "object" &&
    (firstArg as Record<string, unknown>).__ADDFOX_DEBUG__ === true
  );
}

/** Report script load/syntax error (e.g. dynamic import failed). Call from background wrapper. */
export function reportLoadError(entry: string, err: unknown): void {
  const normalized = normalizeError(err);
  safeSendMessage(entry, {
    type: "error",
    message: `[Load/Syntax] ${normalized.message}`,
    stack: normalized.stack,
    time: Date.now(),
  });
}

function buildErrorPayload(event: { error?: unknown; message?: unknown; filename?: unknown; lineno?: unknown; colno?: unknown }): ErrorPayload {
  const err = normalizeError(event.error ?? event.message);
  return {
    type: "error",
    message: err.message,
    stack: err.stack,
    filename: event.filename ? String(event.filename) : "",
    lineno: event.lineno ? Number(event.lineno) : 0,
    colno: event.colno ? Number(event.colno) : 0,
    time: Date.now(),
  };
}

function buildRejectionPayload(event: { reason?: unknown }): ErrorPayload {
  const err = normalizeError(event.reason);
  return {
    type: "unhandledrejection",
    message: err.message,
    stack: err.stack,
    time: Date.now(),
  };
}

function attachListeners(entry: string, target: typeof globalThis): void {
  const addListener = (target as { addEventListener?: (type: string, cb: (event: unknown) => void) => void }).addEventListener;
  if (addListener) {
    addListener("error", (event) => {
      safeSendMessage(entry, buildErrorPayload(event as { error?: unknown; message?: unknown; filename?: unknown; lineno?: unknown; colno?: unknown }));
    });
    addListener("unhandledrejection", (event) => {
      safeSendMessage(entry, buildRejectionPayload(event as { reason?: unknown }));
    });
  }
  // Firefox content script fallback: onerror/onunhandledrejection properties may catch errors
  // that addEventListener misses in the sandboxed global scope.
  const targetRecord = target as Record<string, unknown>;
  if (typeof targetRecord.onerror !== "function") {
    targetRecord.onerror = (message: unknown, filename?: unknown, lineno?: unknown, colno?: unknown, error?: unknown) => {
      safeSendMessage(entry, buildErrorPayload({ error, message, filename, lineno, colno }));
    };
  }
  if (typeof targetRecord.onunhandledrejection !== "function") {
    targetRecord.onunhandledrejection = (event: unknown) => {
      safeSendMessage(entry, buildRejectionPayload(event as { reason?: unknown }));
    };
  }
}

function isObjectLike(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object";
}

function isListenerTarget(value: unknown): value is { addListener: (...args: unknown[]) => void } & Record<string, unknown> {
  return isObjectLike(value) && typeof (value as { addListener?: unknown }).addListener === "function";
}

/** Create error handler that forwards to dev server */
function createErrorHandler(entry: string) {
  return (err: { message: string; stack?: string; time: number }) => {
    sendListenerError(entry, err);
  };
}

function wrapChromeListenerTarget(entry: string, target: { addListener: (...args: unknown[]) => void } & Record<string, unknown>): void {
  if (target[WRAP_KEY]) return;
  target[WRAP_KEY] = true;
  const original = target.addListener;
  const handler = createErrorHandler(entry);
  target.addListener = function (...args: unknown[]) {
    const cb = args[0];
    if (typeof cb !== "function") return original.apply(this, args as []);
    const wrapped = function (this: unknown, ...cbArgs: unknown[]) {
      try {
        return (cb as (...a: unknown[]) => unknown).apply(this, cbArgs);
      } catch (err) {
        const normalized = normalizeError(err);
        handler(normalized);
        throw err;
      }
    };
    const nextArgs = [wrapped, ...args.slice(1)];
    return original.apply(this, nextArgs as []);
  };
}

function getHmrWsPort(): number {
  const g = getGlobalObj() as Record<string, unknown>;
  const port = g["__ADDFOX_WS_PORT__"];
  if (typeof port === "number" && port > 0 && port < 65536) return port;
  return 23333;
}

function getSessionToken(): string | undefined {
  const g = getGlobalObj() as Record<string, unknown>;
  const token = g["__ADDFOX_SESSION_TOKEN__"];
  return typeof token === "string" && token.length > 0 ? token : undefined;
}

function getWebSocketProtocols(): string[] | undefined {
  const token = getSessionToken();
  return token ? ["addfox", token] : undefined;
}

function patchRuntimeWithProxyForRoot(
  entry: string,
  root: Record<string, unknown> | undefined
): void {
  if (!root) return;
  
  // Use wrapBrowser from @addfox/common
  const handler = createErrorHandler(entry);
  const wrappedRoot = wrapBrowser(root as BrowserLike, handler, { isMonitorInternal });
  
  // Copy wrapped runtime back to root
  const wrappedRuntime = (wrappedRoot as BrowserLike).runtime;
  if (wrappedRuntime && typeof wrappedRuntime === "object") {
    Object.defineProperty(root, "runtime", {
      value: wrappedRuntime,
      configurable: true,
      enumerable: true,
      writable: false,
    });
  }
}

function patchRuntimeWithProxy(entry: string): void {
  const g = getGlobalObj() as Record<string, unknown>;
  // Patch both chrome and browser namespaces
  const chromeRoot = g["chrome"];
  const browserRoot = g["browser"];
  if (isObjectLike(chromeRoot)) {
    patchRuntimeWithProxyForRoot(entry, chromeRoot as Record<string, unknown>);
  }
  if (isObjectLike(browserRoot)) {
    patchRuntimeWithProxyForRoot(entry, browserRoot as Record<string, unknown>);
  }
}

function wrapChromeListenersForRoot(entry: string, root: Record<string, unknown> | undefined): void {
  if (!isObjectLike(root)) return;
  const rootRecord = root as Record<string, unknown>;
  for (const key of Object.keys(rootRecord)) {
    if (key === "runtime") continue;
    const ns = rootRecord[key];
    if (isListenerTarget(ns)) wrapChromeListenerTarget(entry, ns);
    if (!isObjectLike(ns)) continue;
    for (const subKey of Object.keys(ns as Record<string, unknown>)) {
      const sub = (ns as Record<string, unknown>)[subKey];
      if (isListenerTarget(sub)) wrapChromeListenerTarget(entry, sub);
    }
  }
}

function wrapChromeListeners(entry: string): void {
  const g = getGlobalObj() as Record<string, unknown>;
  // Wrap listeners for both chrome and browser namespaces
  const chromeRoot = g["chrome"];
  const browserRoot = g["browser"];
  if (isObjectLike(chromeRoot)) {
    wrapChromeListenersForRoot(entry, chromeRoot as Record<string, unknown>);
  }

  if (isObjectLike(browserRoot)) {
    
    wrapChromeListenersForRoot(entry, browserRoot as Record<string, unknown>);
  }
}

function markSetup(entry: string, target: typeof globalThis): boolean {
  const store = (target as Record<string, unknown>)[SETUP_KEY];
  if (store && store instanceof Set) {
    if (store.has(entry)) return false;
    store.add(entry);
    return true;
  }
  const next = new Set<string>([entry]);
  (target as Record<string, unknown>)[SETUP_KEY] = next;
  return true;
}

export function setupAddfoxMonitor(options: AddfoxMonitorOptions): void {
  if (!options || !options.entry) return;
  const target = getGlobalObj();
  if (!markSetup(options.entry, target)) return;
  
  // Set up global error handler for utils/browser to use
  const handler = createErrorHandler(options.entry);
  (target as Record<string, unknown>)[ERROR_HANDLER_KEY] = (err: unknown) => {
    const normalized = normalizeError(err);
    handler(normalized);
  };
  
  attachListeners(options.entry, target);
  // Register before wrapping user listeners, which intentionally skip internal events.
  registerContentTabReporter(options.entry);
  patchRuntimeWithProxy(options.entry);
  wrapChromeListeners(options.entry);
  patchConsole(options.entry);
  patchNetwork(options.entry);
  registerControlHandlers(options.entry);
}

/**
 * Get the entry name that was set up by setupAddfoxMonitor.
 * Returns null if setupAddfoxMonitor hasn't been called yet.
 */
function getSetupEntry(): string | null {
  const target = getGlobalObj();
  const store = (target as Record<string, unknown>)[SETUP_KEY];
  if (store && store instanceof Set && store.size > 0) {
    return Array.from(store as Set<string>)[0] ?? null;
  }
  return null;
}

/**
 * Wrap an imported browser object (e.g., from webextension-polyfill) to capture listener errors.
 * Usage:
 *   import browser from 'webextension-polyfill';
 *   const monitoredBrowser = wrapImportedBrowser(browser);
 *   monitoredBrowser.runtime.onMessage.addListener((msg) => { ... });
 */
export function wrapImportedBrowser<T extends Record<string, unknown>>(browserObj: T): T {
  const entry = getSetupEntry();
  if (!entry) {
    // setupAddfoxMonitor not called yet, return original
    return browserObj;
  }
  
  const handler = createErrorHandler(entry);
  return wrapBrowser(browserObj as BrowserLike, handler, { isMonitorInternal }) as T;
}

/**
 * Wrap an imported runtime object directly to capture listener errors.
 * Usage:
 *   import browser from 'webextension-polyfill';
 *   const runtime = wrapImportedRuntime(browser.runtime);
 *   runtime.onMessage.addListener((msg) => { ... });
 */
export function wrapImportedRuntime<T extends Record<string, unknown>>(runtime: T): T {
  const entry = getSetupEntry();
  if (!entry) {
    // setupAddfoxMonitor not called yet, return original
    return runtime;
  }
  
  // Create a minimal browser-like object with just the runtime
  const handler = createErrorHandler(entry);
  const browserLike = { runtime: runtime as BrowserLike["runtime"] };
  const wrapped = wrapBrowser(browserLike, handler, { isMonitorInternal });
  return (wrapped as { runtime: T }).runtime;
}

/** Default WebSocket port for HMR reload (must match plugin-extension-hmr wsPort). */
export const DEFAULT_HMR_WS_PORT = 23333;

/** Connect to HMR WebSocket; on "reload-extension" call chrome.runtime.reload(). Used by generated background monitor snippet. */
const contentTabs = new Map<number, { url: string; lastSeen: number }>();

function registerContentTabReporter(entry: string): void {
  if (entry === "background") {
    const runtime = getExtensionRuntime();
    runtime?.onMessage?.addListener((raw: unknown, sender: unknown, respond) => {
      const msg = raw as { type?: string; batch?: EventBatch } | null;
      if (msg?.type === "addfox-content-events" && Array.isArray(msg.batch?.events)) {
        const { events, dropped } = msg.batch;
        void postEvents({ events, dropped }).then(respond, () => respond(false));
        return true;
      }
      const tabId = (sender as { tab?: { id?: number } } | undefined)?.tab?.id;
      if (msg?.type === "addfox-content-hello" && typeof tabId === "number") {
        contentTabs.set(tabId, { url: location?.href ?? "", lastSeen: Date.now() });
      }
      return false;
    });
    return;
  }
  if (entry === "content") {
    try {
      const result = getExtensionRuntime()?.sendMessage?.({
        __ADDFOX_DEBUG__: true,
        type: "addfox-content-hello",
        url: location.href,
      }) as { catch?: (cb: () => void) => void } | undefined;
      result?.catch?.(() => {});
    } catch {
      // ignore if background is asleep
    }
  }
}

async function handleBackgroundControlCommand(
  cmd: { actionId?: string; action?: string; surface?: string; area?: string; keys?: unknown; items?: Record<string, unknown>; context?: string; selector?: string; reloadKind?: string },
  socket: WebSocket,
  sendAck: (ok: boolean, data?: unknown, error?: string) => void
): Promise<void> {
  try {
    if (cmd.action === "reload") {
      if (cmd.reloadKind === "reload-extension" || !cmd.reloadKind) {
        sendAck(true, { reloaded: true });
        setTimeout(() => chrome.runtime?.reload?.(), 30);
      } else {
        sendAck(false, undefined, "toggle reload requires reload-manager");
      }
      return;
    }
    if (cmd.action === "inspect_storage") {
      const area = (chrome.storage as unknown as Record<string, { get: (k?: unknown) => Promise<Record<string, unknown>> }>)[cmd.area ?? "local"];
      sendAck(true, await area.get(cmd.keys));
      return;
    }
    if (cmd.action === "set_storage") {
      const area = (chrome.storage as unknown as Record<string, { set: (items: Record<string, unknown>) => Promise<void> }>)[cmd.area ?? "local"];
      await area.set(cmd.items ?? {});
      sendAck(true);
      return;
    }
    if (cmd.action === "open_surface") {
      await openSurface(cmd.surface);
      sendAck(true);
      return;
    }
    if (cmd.action === "inspect_dom") {
      const tabsApi = chrome.tabs as unknown as {
        query: (q: Record<string, unknown>) => Promise<Array<{ id?: number; url?: string }>>;
        sendMessage: (id: number, msg: unknown, cb: (res: unknown) => void) => void;
      };
      let tab: { id?: number; url?: string } | undefined;
      if (cmd.context && cmd.context !== "content") {
        const tabs = await tabsApi.query({});
        tab = tabs.find((t) => t.url?.startsWith("chrome-extension://") && t.url.includes(`/${cmd.context}/`));
      } else {
        const [active] = await tabsApi.query({ active: true, currentWindow: true });
        const isWeb = (u?: string) => Boolean(u && (u.startsWith("http://") || u.startsWith("https://")));
        tab = active && isWeb(active.url) ? active : (await tabsApi.query({})).find((t) => isWeb(t.url));
      }
      let tabId = tab?.id;
      if (!tabId && (!cmd.context || cmd.context === "content")) {
        const recent = Array.from(contentTabs.entries()).sort((a, b) => b[1].lastSeen - a[1].lastSeen)[0];
        tabId = recent?.[0];
      }
      if (!tabId) {
        sendAck(false, undefined, "No matching tab found for DOM inspection");
        return;
      }
      tabsApi.sendMessage(
        tabId,
        { type: "addfox-control", actionId: cmd.actionId, action: "inspect_dom", selector: cmd.selector },
        (res) => {
          const lastErr = (chrome.runtime as unknown as { lastError?: { message?: string } })?.lastError;
          if (lastErr) sendAck(false, undefined, lastErr.message);
          else {
            const r = res as { ok?: boolean; data?: unknown; error?: string } | undefined;
            sendAck(r?.ok !== false, r?.data, r?.error);
          }
        }
      );
      return;
    }
    sendAck(false, undefined, `Unsupported background action: ${cmd.action}`);
  } catch (err) {
    sendAck(false, undefined, err instanceof Error ? err.message : String(err));
  }
}

export function startHmrReloadClient({ controlOnly = false }: { controlOnly?: boolean } = {}): void {
  const runtime = getExtensionRuntime();
  if (!runtime || typeof runtime.reload !== "function") return;
  const reload = runtime.reload.bind(runtime);
  const port = getHmrWsPort();
  const url = `ws://127.0.0.1:${port}`;
  let ws: WebSocket | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  function connect(): void {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    try {
      ws = new WebSocket(url, getWebSocketProtocols());
      ws.onopen = () => {
        try {
          ws?.send(JSON.stringify({ type: "addfox-target-hello", extensionId: chrome.runtime?.id, token: getSessionToken() }));
        } catch {
          // ignore handshake errors
        }
      };
      ws.onmessage = (e) => {
        const text = String(e.data ?? "");
        if (text === "reload-extension" || text === "toggle-extension" || text === "toggle-extension-refresh-page" || text === "toggle-extension-refresh-tab") {
          if (!controlOnly) reload();
          return;
        }
        if (text.startsWith("{")) {
          try {
            const cmd = JSON.parse(text) as { type?: string; actionId?: string };
            if (cmd.type === "addfox-control" && cmd.actionId && ws?.readyState === WebSocket.OPEN) {
              const socket = ws;
              void handleBackgroundControlCommand(cmd, socket, (ok, data, error) => {
                socket.send(JSON.stringify({ type: "addfox-ack", actionId: cmd.actionId, ok, data, error, token: getSessionToken() }));
              });
            }
          } catch {
            // ignore malformed frames
          }
        }
      };
      ws.onclose = () => {
        ws = null;
        if (!reconnectTimer) reconnectTimer = setTimeout(connect, 3000);
      };
      ws.onerror = () => {
        if (ws) ws.close();
      };
    } catch {
      reconnectTimer = setTimeout(connect, 3000);
    }
  }

  connect();
}
