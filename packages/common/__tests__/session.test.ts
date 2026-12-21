import { describe, expect, it, afterEach, rstest } from "@rstest/core";
import { createServer } from "node:net";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  createRuntimeEventStore,
  findAvailablePort,
  getEventLogPath,
  getSessionFilePath,
  isProcessAlive,
  isSessionAlive,
  readSessionFile,
  writeSessionFile,
  type AddfoxSessionInfo,
} from "../src/index.ts";

describe("dev session utilities", () => {
  let tempDir: string | null = null;
  afterEach(() => {
    if (tempDir) {
      rmSync(tempDir, { recursive: true, force: true });
      tempDir = null;
    }
  });

  it("assigns monotonic seq/buildId, filters by kind/level/context/since, and respects count cap", () => {
    const store = createRuntimeEventStore({ sessionId: "s1", maxEvents: 3 });
    store.ingest([{ kind: "console", level: "log", context: "background", message: "boot" }], 1);
    store.ingest(
      [
        { kind: "error", context: "popup", message: "Popup crashed", filename: "popup.js", lineno: 3 },
        { kind: "network", context: "content", message: "fetch failed", url: "https://api.test/x", status: 500 },
      ],
      2
    );
    store.ingest([{ kind: "console", level: "warn", context: "background", message: "slow" }], 2);
    store.ingest([{ kind: "error", context: "background", message: "SW crashed" }], 2);

    expect(store.getLastSeq()).toBe(5);
    expect(store.getCounts().total).toBe(3);
    expect(store.getCounts().dropped).toBe(2);
    expect(store.getCounts(2).currentBuildErrors).toBe(3);

    const errors = store.query({ kind: ["error"], format: "full" });
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatchObject({ seq: 5, buildId: 2, message: "SW crashed" });

    const current = store.query({ since: "current_build", format: "full" }, 2);
    expect(current.map((e) => e.seq)).toEqual([3, 4, 5]);

    const compact = store.query({ level: ["warn", "error"], limit: 1 }) as Array<Record<string, unknown>>;
    expect(compact).toHaveLength(1);
    expect(compact[0].message).toBe("SW crashed");
  });

  it("enforces byte cap, truncates long fields, notifies subscribers, and clears", () => {
    const store = createRuntimeEventStore({ sessionId: "s2", maxEvents: 100, maxBytes: 4096 });
    const seen: number[] = [];
    const unsub = store.subscribe((e) => seen.push(e.seq));
    store.ingest([{ kind: "error", message: "x".repeat(5000), stack: "y".repeat(5000) }], 1);
    store.ingest([{ kind: "error", message: "second" }], 1);
    unsub();

    const all = store.query({ format: "full", limit: 10 });
    expect(all[0].message.length).toBeLessThanOrEqual(2049);
    expect(seen).toEqual([1, 2]);
    store.clear();
    expect(store.getCounts().total).toBe(0);
  });

  it("persists events to ndjson with rotation and reads history tail", async () => {
    tempDir = mkdtempSync(join(tmpdir(), "addfox-session-test-"));
    const logFile = join(tempDir, "logs.ndjson");
    const store = createRuntimeEventStore({ sessionId: "s3", logFilePath: logFile, maxLogFileBytes: 600 });
    store.ingest([{ kind: "console", message: "a".repeat(150) }], 1);
    store.ingest([{ kind: "console", message: "b".repeat(150) }], 1);
    store.ingest([{ kind: "console", message: "c" }], 1);
    await store.flush();

    expect(readFileSync(`${logFile}.1`, "utf-8")).toContain('"message":"a');
    const history = await store.readHistory(5);
    expect(history.length).toBeGreaterThanOrEqual(1);
    await store.close();
    store.ingest([{ kind: "console", message: "after close" }], 1);
    expect(store.getLastSeq()).toBe(3);
  });

  it("pages forward from a cursor while snapshots return the latest events", () => {
    const store = createRuntimeEventStore({ sessionId: "burst" });
    store.ingest(Array.from({ length: 125 }, (_, i) => ({ kind: "console" as const, message: String(i) })));
    const first = store.query({ since: 0, limit: 100 });
    const rest = store.query({ since: Number(first[99].seq), limit: 100 });
    expect([...first, ...rest].map(e => e.seq)).toEqual(Array.from({ length: 125 }, (_, i) => i + 1));
    expect(store.query({ limit: 1 })[0].seq).toBe(125);
  });

  it("writes and reads session.json", async () => {
    tempDir = mkdtempSync(join(tmpdir(), "addfox-session-file-"));
    const file = getSessionFilePath(tempDir);
    const session: AddfoxSessionInfo = {
      schemaVersion: 1,
      sessionId: "abc",
      pid: process.pid,
      status: "ready",
      root: tempDir,
      distPath: join(tempDir, "dist"),
      browser: "chrome",
      buildId: 1,
      compileStatus: "ready",
      wsPort: 23333,
      mcpPort: 23334,
      startedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await Promise.all(Array.from({ length: 12 }, (_, buildId) =>
      writeSessionFile(file, { ...session, buildId })
    ));
    expect((await readSessionFile(file))?.buildId).toBe(11);
    await writeSessionFile(file, session);
    expect(getEventLogPath(tempDir)).toContain("logs.ndjson");
    const loaded = await readSessionFile(file);
    expect(loaded?.sessionId).toBe("abc");
    expect(loaded?.mcpPort).toBe(23334);
    expect(await readSessionFile(join(tempDir, "missing.json"))).toBeNull();
  });

  it("finds the next available port when preferred port is occupied and throws when exhausted", async () => {
    const blocker = createServer();
    await new Promise<void>((r) => blocker.listen(0, "127.0.0.1", r));
    const addr = blocker.address();
    const busyPort = typeof addr === "object" && addr ? addr.port : 0;
    try {
      const free = await findAvailablePort(busyPort, "127.0.0.1", 5);
      expect(free).toBeGreaterThan(busyPort);
      await expect(findAvailablePort(busyPort, "127.0.0.1", 1)).rejects.toThrow(/No available port/);
    } finally {
      blocker.close();
    }
  });

  it("supports previous_build, contains matching, empty current_build, and offline history", async () => {
    const store = createRuntimeEventStore({ sessionId: "s4" });
    store.ingest([{ kind: "error", message: "old failure", stack: "at old.ts:1" }], 1);
    store.ingest([{ kind: "network", message: "request failed", url: "https://api.example.com/data" }], 2);
    expect(store.query({ since: "current_build", format: "full" }, 3)).toEqual([]);
    expect(store.query({ since: "previous_build", format: "full" }, 2).map((e) => e.seq)).toEqual([1, 2]);
    expect(store.query({ contains: "stack", format: "full" })).toHaveLength(0);
    expect(store.query({ contains: "api.example", format: "full" }).map((e) => e.seq)).toEqual([2]);
    expect(store.query({ contains: "old.ts", format: "full" }).map((e) => e.seq)).toEqual([1]);
    expect(store.query({ context: ["content"], format: "full" })).toHaveLength(0);
    expect(await store.readHistory()).toEqual([]);
    await store.close();
  });

  it("normalizes unknown kinds/levels and skips invalid inputs", async () => {
    const store = createRuntimeEventStore({ sessionId: "s6" });
    store.ingest([
      null as never,
      { kind: "weird", message: 123 } as never,
      { kind: "weird", level: "verbose", context: "  custom  ", message: "normalized" } as never,
      { kind: "console", level: "debug", message: "dbg" },
      { kind: "console", level: "info", message: "info" },
      { kind: "console", level: "log", message: "log" },
      { kind: "error", level: "warn", message: "warn" },
    ]);
    const all = store.query({ format: "full", limit: 10 });
    expect(all).toHaveLength(5);
    expect(all[0]).toMatchObject({ kind: "error", level: "error", context: "custom" });
    expect(store.query({ since: 99, format: "full" })).toEqual([]);
    expect(store.getCounts().byLevel.debug).toBe(1);
    expect(store.getCounts().byKind.error).toBe(2);
    await findAvailablePort(39990, "127.0.0.1");
    await expect(findAvailablePort(39990)).resolves.toBeGreaterThanOrEqual(39990);
  });

  it("checks session liveness via PID and status", async () => {
    expect(isProcessAlive(-1)).toBe(false);
    expect(isProcessAlive(0)).toBe(false);
    const killSpy = rstest.spyOn(process, "kill").mockImplementation((pid: number) => {
      if (pid === 12345) return true;
      if (pid === 12346) throw Object.assign(new Error("perm"), { code: "EPERM" });
      throw Object.assign(new Error("no proc"), { code: "ESRCH" });
    });
    expect(isProcessAlive(12345)).toBe(true);
    expect(isProcessAlive(12346)).toBe(true);
    expect(isProcessAlive(12347)).toBe(false);
    expect(isSessionAlive(null)).toBe(false);
    const base = {
      schemaVersion: 1 as const,
      sessionId: "x",
      pid: 12345,
      root: "/tmp",
      distPath: "/tmp/dist",
      browser: "chrome",
      buildId: 1,
      compileStatus: "ready" as const,
      wsPort: 23333,
      startedAt: "",
      updatedAt: "",
    };
    expect(isSessionAlive({ ...base, status: "stopped" })).toBe(false);
    expect(isSessionAlive({ ...base, status: "ready", pid: 12347 })).toBe(false);
    expect(isSessionAlive({ ...base, status: "ready" })).toBe(true);
    killSpy.mockRestore();
  });

  it("readHistory tolerates truncated lines from interrupted writes", async () => {
    tempDir = mkdtempSync(join(tmpdir(), "addfox-history-test-"));
    const logFile = join(tempDir, "logs.ndjson");
    const store = createRuntimeEventStore({ sessionId: "s7", logFilePath: logFile });
    store.ingest([{ kind: "console", level: "info", message: "valid entry" }]);
    await store.flush();
    writeFileSync(logFile, '{"seq":99,"message":"truncated', { flag: "a" });
    const history = await store.readHistory();
    expect(history).toHaveLength(1);
    expect(history[0].message).toBe("valid entry");
  });
});
