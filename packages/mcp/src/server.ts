import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { ControlCommand, RuntimeEventKind, RuntimeEventLevel } from "@addfox/common";
import {
  queryOfficialExtensionDocs,
  type ExtensionDocSection,
  type ExtensionDocSource,
} from "./docs-lookup.ts";
import type { AddfoxMcpContext, AddfoxMcpServerHandle, ReloadKind } from "./types.ts";

export const DEFAULT_MCP_PORT = 23334;
const MCP_PROTOCOL_VERSION = "2025-03-26";

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

const MCP_TOOLS = [
  {
    name: "get_session",
    description:
      "Handshake with the running Addfox dev session. Returns version, sessionId, buildId, compile status/errors, browser attachment state, CDP endpoint (for chrome-devtools-mcp / Playwright), and event counts.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "query_events",
    description:
      "Query unified runtime events (console logs, uncaught errors, failed network requests) across background, content, popup, and other extension contexts. Supports filtering by build, kind, level, context, and keyword.",
    inputSchema: {
      type: "object",
      properties: {
        kind: {
          type: "array",
          items: { type: "string", enum: ["console", "error", "network"] },
          description: "Event kinds to include. Defaults to all kinds.",
        },
        level: {
          type: "array",
          items: { type: "string", enum: ["debug", "log", "info", "warn", "error"] },
          description: "Levels to include. Defaults to ['error', 'warn'].",
        },
        context: {
          type: "array",
          items: { type: "string" },
          description: "Entry/context names to include (e.g. ['background', 'content', 'popup']).",
        },
        since: {
          description: "'current_build' (default), 'previous_build', 'all', or a numeric seq cursor to page forward from lastSeq.",
          anyOf: [{ type: "string", enum: ["current_build", "previous_build", "all"] }, { type: "number" }],
        },
        contains: { type: "string", description: "Case-insensitive substring filter on message, stack, or URL." },
        limit: { type: "number", description: "Max events to return (1-100, default 20)." },
        format: { type: "string", enum: ["compact", "full"], description: "Defaults to 'compact'." },
        clear: { type: "boolean", description: "When true, clear the in-memory event buffer after reading." },
      },
      additionalProperties: false,
    },
  },
  {
    name: "inspect_extension",
    description:
      "Read live extension internals: resolved manifest & entries ('manifest'), chrome.storage ('storage'), or rendered DOM of an extension page / content script ('dom').",
    inputSchema: {
      type: "object",
      properties: {
        target: { type: "string", enum: ["manifest", "storage", "dom"] },
        area: { type: "string", enum: ["sync", "local", "session"], description: "Storage area (default 'local')." },
        keys: { description: "Storage keys to read (string, string[], or omitted for all)." },
        context: { type: "string", description: "For dom: 'popup', 'options', or 'content' (active tab)." },
        selector: { type: "string", description: "For dom: CSS selector (default 'body')." },
      },
      required: ["target"],
      additionalProperties: false,
    },
  },
  {
    name: "control_extension",
    description:
      "Perform a dev action and wait for browser acknowledgment: 'reload' extension, 'clear_events', 'open_surface' (popup/options/sidepanel), or 'set_storage'.",
    inputSchema: {
      type: "object",
      properties: {
        action: { type: "string", enum: ["reload", "clear_events", "open_surface", "set_storage"] },
        reloadKind: {
          type: "string",
          enum: ["reload-extension", "toggle-extension", "toggle-extension-refresh-page"],
          description: "Reload scope for action='reload' (default 'reload-extension').",
        },
        surface: { type: "string", enum: ["popup", "options", "sidepanel"] },
        area: { type: "string", enum: ["sync", "local", "session"] },
        items: { type: "object", description: "Key-value pairs for action='set_storage'." },
      },
      required: ["action"],
      additionalProperties: false,
    },
  },
  {
    name: "query_extension_docs",
    description:
      "Fetch live official Chrome Extensions (developer.chrome.com/docs/extensions, English) or MDN WebExtensions API documentation, enriched with project-aware manifest permission/entry checks (comparing against this project's manifest.json), MV3 caveats, and Firefox compatibility.",
    inputSchema: {
      type: "object",
      properties: {
        api: {
          type: "string",
          description:
            "Chrome/WebExtension API namespace or manifest key (e.g. 'tabs', 'chrome.sidePanel', 'storage', 'scripting', 'declarativeNetRequest', 'offscreen', 'manifest/permissions') or an official developer.chrome.com/developer.mozilla.org URL.",
        },
        query: {
          type: "string",
          description:
            "Natural-language feature or keyword query (English or Chinese, e.g. 'side panel', 'capture tab screenshot', 'context menu', '拦截请求') when the exact API name is unknown.",
        },
        source: {
          type: "string",
          enum: ["chrome", "mdn"],
          description: "Documentation source: 'chrome' (developer.chrome.com, default) or 'mdn' (MDN WebExtensions).",
        },
        section: {
          type: "string",
          enum: ["all", "overview", "permissions", "methods", "events", "types", "examples"],
          description: "Optional section filter to extract only relevant headings and save tokens. Defaults to 'all'.",
        },
        maxChars: {
          type: "number",
          description: "Maximum extracted text length to return (500-16000, default 6000).",
        },
      },
      additionalProperties: false,
    },
  },
] as const;

function readBuiltManifest(distPath: string): Record<string, unknown> | null {
  const manifestPath = resolve(distPath, "manifest.json");
  if (!existsSync(manifestPath)) return null;
  try {
    return JSON.parse(readFileSync(manifestPath, "utf-8")) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function stringArray(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.filter((item): item is string => typeof item === "string");
}

async function executeTool(
  name: string,
  args: Record<string, unknown>,
  ctx: AddfoxMcpContext
): Promise<{ content: { type: "text"; text: string }[]; isError?: boolean }> {
  const ok = (data: unknown) => ({
    content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
  });
  const buildId = ctx.getBuildId?.() ?? 0;

  switch (name) {
    case "get_session":
    case "get_extension_status": {
      const compile = ctx.getCompileState();
      const store = ctx.getEventStore?.();
      const counts = store?.getCounts(buildId);
      const cdpUrl = ctx.getCdpUrl?.() ?? (ctx.resolveCdpUrl ? await ctx.resolveCdpUrl() : ctx.cdpUrl);
      return ok({
        framework: "addfox",
        version: ctx.version,
        sessionId: ctx.sessionId ?? store?.sessionId ?? null,
        buildId,
        lastSeq: store?.getLastSeq() ?? 0,
        root: ctx.root,
        distPath: ctx.distPath,
        browser: ctx.browser,
        launch: ctx.launch,
        devServerUrl: ctx.getDevServerUrl() ?? null,
        debug: ctx.debug,
        hotReload: ctx.hotReload,
        compile,
        browserAttached: ctx.getBrowserAttached?.() ?? false,
        wsPort: ctx.wsPort ?? null,
        cdpPort: ctx.cdpPort ?? null,
        cdpUrl: cdpUrl ?? null,
        eventCounts: counts ?? { total: 0, dropped: 0, currentBuildErrors: ctx.getRuntimeErrors().length },
        runtimeErrorCount: ctx.getRuntimeErrors().length,
        capabilities: {
          unifiedEvents: Boolean(store),
          browserControl: Boolean(ctx.control),
          cdpEndpoint: Boolean(cdpUrl),
        },
      });
    }

    case "query_events": {
      const store = ctx.getEventStore?.();
      if (!store) {
        const fallbackErrors = ctx.getRuntimeErrors();
        return ok({
          sessionId: ctx.sessionId ?? null,
          buildId,
          lastSeq: 0,
          dropped: 0,
          count: fallbackErrors.length,
          events: fallbackErrors,
          note: "Unified event store unavailable; returning legacy runtime error buffer.",
        });
      }
      const sinceArg = args.since;
      const since =
        sinceArg === "all" ? undefined : typeof sinceArg === "number"
          ? sinceArg
          : sinceArg === "previous_build"
            ? "previous_build"
            : "current_build";
      const rawFormat = args.format === "full" ? "full" : "compact";
      const level = stringArray(args.level) as RuntimeEventLevel[] | undefined;
      const limit = typeof args.limit === "number" ? args.limit : 20;
      const events = store.query(
        {
          kind: stringArray(args.kind) as RuntimeEventKind[] | undefined,
          level: level ?? (args.clear === true ? undefined : ["error", "warn"]),
          context: stringArray(args.context),
          since,
          contains: typeof args.contains === "string" ? args.contains : undefined,
          limit,
          format: rawFormat,
        },
        buildId
      );
      if (args.clear === true) store.clear();
      return ok({
        sessionId: store.sessionId,
        buildId,
        lastSeq: typeof since === "number" && events.length
          ? Number(events[events.length - 1].seq)
          : store.getLastSeq(),
        dropped: store.getCounts(buildId).dropped,
        count: events.length,
        events,
      });
    }

    case "inspect_extension": {
      const target = typeof args.target === "string" ? args.target : "manifest";
      if (target === "manifest") {
        const builtManifest = readBuiltManifest(ctx.distPath);
        const manifest = builtManifest ?? ctx.getManifestFallback();
        const metaDir = resolve(ctx.root, ctx.outputRoot);
        return ok({
          manifestSource: builtManifest ? resolve(ctx.distPath, "manifest.json") : "config",
          manifest,
          entries: ctx.entries.map((e) => ({
            name: e.name,
            scriptPath: e.scriptPath,
            htmlPath: e.htmlPath ?? null,
            html: e.html ?? null,
            htmlOnly: e.htmlOnly ?? false,
          })),
          aiFiles: {
            llmsTxt: resolve(metaDir, "llms.txt"),
            metaMd: resolve(metaDir, "meta.md"),
            errorMd: resolve(metaDir, "error.md"),
          },
        });
      }
      if (!ctx.control) {
        throw new Error("Browser control channel is not available (requires addfox dev --mcp)");
      }
      if (target === "storage") {
        const area = args.area === "sync" || args.area === "session" ? args.area : "local";
        const keys =
          typeof args.keys === "string" || Array.isArray(args.keys)
            ? (args.keys as string | string[])
            : undefined;
        const res = await ctx.control({ action: "inspect_storage", area, keys });
        if (!res.ok) throw new Error(res.error ?? "Failed to read storage");
        return ok(res.data);
      }
      if (target === "dom") {
        const context = typeof args.context === "string" ? args.context : "content";
        const selector = typeof args.selector === "string" ? args.selector : "body";
        const res = await ctx.control({ action: "inspect_dom", context, selector });
        if (!res.ok) throw new Error(res.error ?? "Failed to inspect DOM");
        return ok(res.data);
      }
      throw new Error(`Unknown inspect target: ${target}`);
    }

    case "control_extension": {
      const action = args.action;
      if (action !== "reload" && action !== "clear_events" && action !== "open_surface" && action !== "set_storage") {
        throw new Error("Unknown action. Use reload, clear_events, open_surface or set_storage.");
      }
      if (action === "clear_events") {
        ctx.getEventStore?.()?.clear();
        ctx.clearRuntimeErrors();
        return ok({ cleared: true });
      }
      const validKinds: ReloadKind[] = [
        "reload-extension",
        "toggle-extension",
        "toggle-extension-refresh-page",
      ];
      if (args.reloadKind !== undefined && !validKinds.includes(args.reloadKind as ReloadKind)) {
        throw new Error("Unsupported reloadKind. Use " + validKinds.join(", "));
      }
      const reloadKind = (args.reloadKind ?? "reload-extension") as ReloadKind;
      if (action === "reload" && !ctx.control) {
        await ctx.triggerReload(reloadKind);
        return ok({ triggered: true, kind: reloadKind, ack: false });
      }
      if (!ctx.control) throw new Error("Browser control channel is not available");
      const command: Omit<ControlCommand, "actionId"> =
        action === "open_surface"
          ? {
              action,
              surface: args.surface === "options" || args.surface === "sidepanel" ? args.surface : "popup",
            }
          : action === "set_storage"
            ? {
                action,
                area: args.area === "sync" || args.area === "session" ? args.area : "local",
                items: args.items && typeof args.items === "object" ? (args.items as Record<string, unknown>) : {},
              }
            : { action: "reload", reloadKind };
      const result = await ctx.control(command);
      if (!result.ok) throw new Error(result.error ?? `Control action ${action} failed`);
      return ok(result);
    }

    case "get_runtime_errors": {
      const entry = typeof args.entry === "string" ? args.entry : undefined;
      const shouldClear = args.clear === true;
      const errors = ctx.getRuntimeErrors(entry);
      if (shouldClear) ctx.clearRuntimeErrors();
      return ok({
        count: errors.length,
        entry: entry ?? null,
        cleared: shouldClear,
        errors,
      });
    }

    case "clear_runtime_errors": {
      const previousCount = ctx.getRuntimeErrors().length;
      ctx.clearRuntimeErrors();
      return ok({ cleared: true, previousCount });
    }

    case "reload_extension": {
      return executeTool("control_extension", { action: "reload", reloadKind: args.kind }, ctx);
    }

    case "inspect_manifest_and_entries": {
      return executeTool("inspect_extension", { target: "manifest" }, ctx);
    }

    case "query_extension_docs": {
      const api = typeof args.api === "string" ? args.api : undefined;
      const query = typeof args.query === "string" ? args.query : undefined;
      const source: ExtensionDocSource = args.source === "mdn" ? "mdn" : "chrome";
      const validSections: ExtensionDocSection[] = [
        "all",
        "overview",
        "permissions",
        "methods",
        "events",
        "types",
        "examples",
      ];
      const rawSection = typeof args.section === "string" ? args.section : "all";
      const section: ExtensionDocSection = validSections.includes(rawSection as ExtensionDocSection)
        ? (rawSection as ExtensionDocSection)
        : "all";
      const maxChars = typeof args.maxChars === "number" ? args.maxChars : undefined;
      const manifest = readBuiltManifest(ctx.distPath) ?? ctx.getManifestFallback();
      const doc = await queryOfficialExtensionDocs({
        api,
        query,
        source,
        section,
        maxChars,
        project: {
          manifest,
          entryNames: ctx.entries.map((e) => e.name),
          targetBrowser: ctx.browser,
        },
      });
      return ok(doc);
    }

    default:
      return {
        isError: true,
        content: [{ type: "text", text: `Unknown tool: ${name}` }],
      };
  }
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

function readRequestBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolveBody, reject) => {
    let body = "";
    req.setEncoding("utf8");
    req.on("data", (chunk: string) => {
      body += chunk;
    });
    req.on("end", () => resolveBody(body));
    req.on("error", reject);
  });
}

async function handleJsonRpc(
  reqBody: JsonRpcRequest,
  ctx: AddfoxMcpContext
): Promise<{ status: number; payload?: unknown }> {
  const { id, method, params } = reqBody;

  if (!method || typeof method !== "string") {
    return {
      status: 400,
      payload: {
        jsonrpc: "2.0",
        id: id ?? null,
        error: { code: -32600, message: "Invalid Request: missing method" },
      },
    };
  }

  // Notifications have no id and require 202 Accepted with no body
  if (method.startsWith("notifications/")) {
    return { status: 202 };
  }

  if (method === "initialize") {
    return {
      status: 200,
      payload: {
        jsonrpc: "2.0",
        id: id ?? null,
        result: {
          protocolVersion: MCP_PROTOCOL_VERSION,
          capabilities: { tools: {} },
          serverInfo: {
            name: "addfox-dev",
            version: ctx.version,
          },
        },
      },
    };
  }

  if (method === "ping") {
    return {
      status: 200,
      payload: { jsonrpc: "2.0", id: id ?? null, result: {} },
    };
  }

  if (method === "tools/list") {
    return {
      status: 200,
      payload: {
        jsonrpc: "2.0",
        id: id ?? null,
        result: { tools: MCP_TOOLS },
      },
    };
  }

  if (method === "tools/call") {
    const toolName = typeof params?.name === "string" ? params.name : "";
    const toolArgs =
      params?.arguments && typeof params.arguments === "object" && !Array.isArray(params.arguments)
        ? (params.arguments as Record<string, unknown>)
        : {};
    if (!toolName) {
      return {
        status: 200,
        payload: {
          jsonrpc: "2.0",
          id: id ?? null,
          error: { code: -32602, message: "Invalid params: missing tool name" },
        },
      };
    }
    try {
      const result = await executeTool(toolName, toolArgs, ctx);
      return {
        status: 200,
        payload: { jsonrpc: "2.0", id: id ?? null, result },
      };
    } catch (err) {
      return {
        status: 200,
        payload: {
          jsonrpc: "2.0",
          id: id ?? null,
          result: {
            isError: true,
            content: [{ type: "text", text: err instanceof Error ? err.message : String(err) }],
          },
        },
      };
    }
  }

  return {
    status: 200,
    payload: {
      jsonrpc: "2.0",
      id: id ?? null,
      error: { code: -32601, message: `Method not found: ${method}` },
    },
  };
}

/**
 * Start Addfox's local Streamable HTTP MCP server on `http://127.0.0.1:<port>/mcp`.
 * Binds to loopback only so only local coding agents can connect.
 */
export async function startAddfoxMcpServer(
  ctx: AddfoxMcpContext,
  port: number = DEFAULT_MCP_PORT
): Promise<AddfoxMcpServerHandle> {
  const server: Server = createServer((req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept, Mcp-Session-Id");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");

    if (req.method === "OPTIONS") {
      res.writeHead(204).end();
      return;
    }

    const pathname = (req.url ?? "/").split("?")[0];

    if (req.method === "GET" && pathname === "/health") {
      sendJson(res, 200, { ok: true, server: "addfox-dev", version: ctx.version });
      return;
    }

    if (req.method === "POST" && pathname === "/mcp") {
      void readRequestBody(req)
        .then(async (raw) => {
          let parsed: JsonRpcRequest;
          try {
            parsed = JSON.parse(raw) as JsonRpcRequest;
          } catch {
            sendJson(res, 400, {
              jsonrpc: "2.0",
              id: null,
              error: { code: -32700, message: "Parse error: invalid JSON" },
            });
            return;
          }
          const result = await handleJsonRpc(parsed, ctx);
          if (result.status === 202) {
            res.writeHead(202).end();
            return;
          }
          sendJson(res, result.status, result.payload);
        })
        .catch(() => {
          if (!res.headersSent) {
            sendJson(res, 500, {
              jsonrpc: "2.0",
              id: null,
              error: { code: -32603, message: "Internal error" },
            });
          }
        });
      return;
    }

    sendJson(res, 404, { error: "Not Found", mcpEndpoint: "/mcp" });
  });

  await new Promise<void>((resolveListen, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => {
      server.off("error", reject);
      resolveListen();
    });
  });

  const addr = server.address();
  const actualPort = typeof addr === "object" && addr ? addr.port : port;

  return {
    port: actualPort,
    url: `http://127.0.0.1:${actualPort}/mcp`,
    close: () =>
      new Promise<void>((resolveClose) => {
        server.close(() => resolveClose());
      }),
  };
}
