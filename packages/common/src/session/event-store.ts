import { appendFile, mkdir, rename, stat } from "node:fs/promises";
import { dirname } from "node:path";
import type {
  EventSince,
  RuntimeEvent,
  RuntimeEventCounts,
  RuntimeEventInput,
  RuntimeEventKind,
  RuntimeEventLevel,
  RuntimeEventQuery,
} from "./types.js";

export interface RuntimeEventStoreOptions {
  sessionId: string;
  maxEvents?: number;
  maxBytes?: number;
  logFilePath?: string;
  maxLogFileBytes?: number;
}

export interface RuntimeEventStore {
  readonly sessionId: string;
  ingest(events: RuntimeEventInput[], buildId?: number): RuntimeEvent[];
  query(query?: RuntimeEventQuery, currentBuildId?: number): RuntimeEvent[] | Array<Record<string, unknown>>;
  clear(): void;
  getCounts(currentBuildId?: number): RuntimeEventCounts;
  getLastSeq(): number;
  readHistory(limit?: number): Promise<RuntimeEvent[]>;
  subscribe(listener: (event: RuntimeEvent) => void): () => void;
  flush(): Promise<void>;
  close(): Promise<void>;
}

const DEFAULT_MAX_EVENTS = 500;
const DEFAULT_MAX_BYTES = 1024 * 1024;
const DEFAULT_MAX_LOG_BYTES = 5 * 1024 * 1024;
const MAX_FIELD_CHARS = 2048;

function truncate(value: string | undefined, max = MAX_FIELD_CHARS): string | undefined {
  if (typeof value !== "string") return undefined;
  return value.length > max ? `${value.slice(0, max)}…` : value;
}

function estimateSize(event: RuntimeEvent): number {
  return (
    120 +
    event.message.length * 2 +
    (event.stack?.length ?? 0) * 2 +
    (event.url?.length ?? 0) * 2 +
    event.context.length * 2
  );
}

export function createRuntimeEventStore(options: RuntimeEventStoreOptions): RuntimeEventStore {
  const maxEvents = Math.max(1, options.maxEvents ?? DEFAULT_MAX_EVENTS);
  const maxBytes = Math.max(512, options.maxBytes ?? DEFAULT_MAX_BYTES);
  const maxLogFileBytes = Math.max(256, options.maxLogFileBytes ?? DEFAULT_MAX_LOG_BYTES);
  const logFilePath = options.logFilePath;

  let events: RuntimeEvent[] = [];
  let totalBytes = 0;
  let seq = 0;
  let dropped = 0;
  let closed = false;
  let pendingWrite: Promise<void> = Promise.resolve();
  let currentLogBytes = 0;
  let logInitialized = false;
  const listeners = new Set<(event: RuntimeEvent) => void>();

  function evict(): void {
    while (events.length > maxEvents || (totalBytes > maxBytes && events.length > 1)) {
      const removed = events.shift();
      if (removed) totalBytes -= estimateSize(removed);
      dropped += 1;
    }
  }

  async function appendToDisk(batch: RuntimeEvent[]): Promise<void> {
    if (!logFilePath || closed || batch.length === 0) return;
    try {
      await mkdir(dirname(logFilePath), { recursive: true });
      if (!logInitialized) {
        logInitialized = true;
        currentLogBytes = await stat(logFilePath).then((s) => s.size).catch(() => 0);
      }
      const lines = batch.map((e) => JSON.stringify(e)).join("\n") + "\n";
      const size = Buffer.byteLength(lines);
      if (currentLogBytes + size > maxLogFileBytes) {
        await rename(logFilePath, `${logFilePath}.1`).catch(() => {});
        currentLogBytes = 0;
      }
      await appendFile(logFilePath, lines, "utf-8");
      currentLogBytes += size;
    } catch {
      // Disk logging is best-effort and never blocks the dev server.
    }
  }

  return {
    sessionId: options.sessionId,

    ingest(inputs, buildId = 0) {
      if (closed || !Array.isArray(inputs)) return [];
      const accepted: RuntimeEvent[] = [];
      for (const input of inputs) {
        if (!input || typeof input.message !== "string") continue;
        seq += 1;
        const kind: RuntimeEventKind =
          input.kind === "console" || input.kind === "network" ? input.kind : "error";
        const level: RuntimeEventLevel =
          input.level === "debug" || input.level === "log" || input.level === "info" || input.level === "warn"
            ? input.level
            : "error";
        const event: RuntimeEvent = {
          seq,
          sessionId: options.sessionId,
          buildId: Number.isFinite(buildId) ? buildId : 0,
          kind,
          level,
          context: truncate(input.context?.trim() || "unknown", 80) ?? "unknown",
          message: truncate(input.message) ?? "",
          stack: truncate(input.stack),
          filename: truncate(input.filename, 500),
          lineno: typeof input.lineno === "number" ? input.lineno : undefined,
          colno: typeof input.colno === "number" ? input.colno : undefined,
          url: truncate(input.url, 500),
          method: truncate(input.method, 20),
          status: typeof input.status === "number" ? input.status : undefined,
          durationMs: typeof input.durationMs === "number" ? input.durationMs : undefined,
          timestamp: typeof input.timestamp === "number" ? input.timestamp : Date.now(),
        };
        events.push(event);
        totalBytes += estimateSize(event);
        accepted.push(event);
        for (const listener of listeners) {
          try { listener(event); } catch { /* ignore listener errors */ }
        }
      }
      if (accepted.length > 0) {
        evict();
        pendingWrite = pendingWrite.then(() => appendToDisk(accepted));
      }
      return accepted;
    },

    query(query = {}, currentBuildId = 0) {
      let minSeq = 0;
      if (typeof query.since === "number") {
        minSeq = query.since;
      } else if (query.since === "current_build") {
        const seqs = events.filter((e) => e.buildId === currentBuildId).map((e) => e.seq);
        minSeq = seqs.length > 0 ? Math.min(...seqs) - 1 : Number.MAX_SAFE_INTEGER;
      } else if (query.since === "previous_build") {
        const seqs = events.filter((e) => e.buildId >= currentBuildId - 1).map((e) => e.seq);
        minSeq = seqs.length > 0 ? Math.min(...seqs) - 1 : Number.MAX_SAFE_INTEGER;
      }

      const needle = query.contains?.toLowerCase();
      let matched = events.filter((e) => {
        if (e.seq <= minSeq) return false;
        if (query.kind?.length && !query.kind.includes(e.kind)) return false;
        if (query.level?.length && !query.level.includes(e.level)) return false;
        if (query.context?.length) {
          const ctx = e.context.toLowerCase();
          if (!query.context.some((c) => ctx === c.toLowerCase() || ctx.startsWith(`${c.toLowerCase()}:`))) return false;
        }
        if (needle && !e.message.toLowerCase().includes(needle) && !e.stack?.toLowerCase().includes(needle) && !e.url?.toLowerCase().includes(needle)) {
          return false;
        }
        return true;
      });

      const limit = Math.min(Math.max(1, query.limit ?? 20), 100);
      // Cursor reads page forward. Snapshot reads show the most recent events.
      if (matched.length > limit) {
        matched = typeof query.since === "number" ? matched.slice(0, limit) : matched.slice(-limit);
      }

      if (query.format === "full") return matched;
      return matched.map((e) => {
        const compact: Record<string, unknown> = {
          seq: e.seq,
          buildId: e.buildId,
          context: e.context,
          kind: e.kind,
          level: e.level,
          message: e.message,
        };
        if (e.filename) compact.location = `${e.filename}${e.lineno ? `:${e.lineno}` : ""}${e.colno ? `:${e.colno}` : ""}`;
        if (e.stack) compact.stack = e.stack;
        if (e.url) compact.url = e.url;
        if (e.status != null) compact.status = e.status;
        return compact;
      });
    },

    clear() {
      events = [];
      totalBytes = 0;
      dropped = 0;
    },

    getCounts(currentBuildId = 0) {
      const byKind: Record<RuntimeEventKind, number> = { console: 0, error: 0, network: 0 };
      const byLevel: Record<RuntimeEventLevel, number> = { debug: 0, log: 0, info: 0, warn: 0, error: 0 };
      let currentBuildErrors = 0;
      for (const e of events) {
        byKind[e.kind] += 1;
        byLevel[e.level] += 1;
        if (e.buildId === currentBuildId && (e.level === "error" || e.level === "warn")) currentBuildErrors += 1;
      }
      return { total: events.length, dropped, byKind, byLevel, currentBuildErrors } as RuntimeEventCounts & { currentBuildErrors: number };
    },

    getLastSeq() {
      return seq;
    },

    async readHistory(limit = 100) {
      if (!logFilePath) return [];
      try {
        const info = await stat(logFilePath);
        const readSize = Math.min(info.size, 128 * 1024);
        const buffer = Buffer.alloc(readSize);
        const { open } = await import("node:fs/promises");
        const handle = await open(logFilePath, "r");
        try {
          await handle.read(buffer, 0, readSize, info.size - readSize);
        } finally {
          await handle.close();
        }
        const lines = buffer.toString("utf-8").split("\n").filter(Boolean);
        if (info.size > readSize) lines.shift();
        const result: RuntimeEvent[] = [];
        for (const line of lines.slice(-Math.min(Math.max(1, limit), 500))) {
          try {
            result.push(JSON.parse(line) as RuntimeEvent);
          } catch {
            // Skip truncated or malformed lines from an interrupted write.
          }
        }
        return result;
      } catch {
        return [];
      }
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    flush() {
      return pendingWrite;
    },

    async close() {
      await pendingWrite;
      closed = true;
      listeners.clear();
    },
  };
}

export type { EventSince };
