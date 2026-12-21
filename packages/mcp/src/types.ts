import type {
  AddfoxSessionInfo,
  ControlCommand,
  ControlResult,
  RuntimeEventStore,
} from "@addfox/common";

export type ReloadKind =
  | "reload-extension"
  | "toggle-extension"
  | "toggle-extension-refresh-page";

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

export interface McpEntryInfo {
  name: string;
  scriptPath: string;
  htmlPath?: string;
  html?: boolean;
  htmlOnly?: boolean;
}

export interface DevCompileState {
  status: "idle" | "compiling" | "ready" | "error";
  compileCount: number;
  lastCompileMs: number | null;
  lastCompiledAt: string | null;
  buildErrors: string[];
}

export interface AddfoxMcpContext {
  version: string;
  root: string;
  outputRoot: string;
  distPath: string;
  browser: string;
  launch: string;
  debug: boolean;
  hotReload: boolean;
  entries: McpEntryInfo[];
  getDevServerUrl: () => string | undefined;
  getCompileState: () => DevCompileState;
  getManifestFallback: () => Record<string, unknown>;
  getRuntimeErrors: (entry?: string) => ExtensionErrorPayload[];
  clearRuntimeErrors: () => void;
  triggerReload: (kind: ReloadKind) => Promise<void> | void;
  sessionId?: string;
  wsPort?: number;
  cdpPort?: number;
  cdpUrl?: string;
  getCdpUrl?: () => string | undefined;
  resolveCdpUrl?: () => Promise<string | undefined>;
  getBuildId?: () => number;
  getEventStore?: () => RuntimeEventStore;
  getBrowserAttached?: () => boolean;
  control?: (command: Omit<ControlCommand, "actionId">) => Promise<ControlResult>;
  readSession?: () => Promise<AddfoxSessionInfo | null>;
}

export interface AddfoxMcpServerHandle {
  url: string;
  port: number;
  close: () => Promise<void>;
}
