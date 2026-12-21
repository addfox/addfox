export type RuntimeEventKind = "console" | "error" | "network";
export type RuntimeEventLevel = "debug" | "log" | "info" | "warn" | "error";

export interface RuntimeEventInput {
  kind: RuntimeEventKind;
  level?: RuntimeEventLevel;
  context?: string;
  message: string;
  stack?: string;
  filename?: string;
  lineno?: number;
  colno?: number;
  url?: string;
  method?: string;
  status?: number;
  durationMs?: number;
  timestamp?: number;
}

export interface RuntimeEvent extends RuntimeEventInput {
  seq: number;
  sessionId: string;
  buildId: number;
  context: string;
  level: RuntimeEventLevel;
  timestamp: number;
}

export type EventSince = "current_build" | "previous_build" | number;

export interface RuntimeEventQuery {
  kind?: RuntimeEventKind[];
  level?: RuntimeEventLevel[];
  context?: string[];
  since?: EventSince;
  contains?: string;
  limit?: number;
  format?: "compact" | "full";
}

export interface RuntimeEventCounts {
  total: number;
  dropped: number;
  byKind: Record<RuntimeEventKind, number>;
  byLevel: Record<RuntimeEventLevel, number>;
}

export interface AddfoxSessionInfo {
  schemaVersion: 1;
  sessionId: string;
  sessionToken?: string;
  pid: number;
  status: "starting" | "ready" | "stopped";
  root: string;
  distPath: string;
  browser: string;
  buildId: number;
  compileStatus: "idle" | "compiling" | "ready" | "error";
  wsPort: number;
  mcpPort?: number;
  mcpUrl?: string;
  cdpPort?: number;
  cdpUrl?: string;
  startedAt: string;
  updatedAt: string;
}

export interface ControlCommand {
  actionId: string;
  action: "reload" | "open_surface" | "inspect_storage" | "inspect_dom" | "set_storage";
  reloadKind?: "reload-extension" | "toggle-extension" | "toggle-extension-refresh-page";
  surface?: "popup" | "options" | "sidepanel";
  context?: string;
  selector?: string;
  area?: "sync" | "local" | "session";
  keys?: string | string[];
  items?: Record<string, unknown>;
}

export interface ControlResult {
  actionId: string;
  ok: boolean;
  data?: unknown;
  error?: string;
}
