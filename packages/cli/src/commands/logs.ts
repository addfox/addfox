import { existsSync, readFileSync, statSync } from "node:fs";
import { getEventLogPath, getSessionFilePath, isSessionAlive, readSessionFile, type RuntimeEvent } from "@addfox/common";
interface LogsOptions {
  json: boolean;
  follow: boolean;
  all: boolean;
  limit: number;
  level?: string[];
  context?: string[];
  contains?: string;
}

function parseLogsArgs(argv: string[]): LogsOptions {
  const opts: LogsOptions = { json: false, follow: false, all: false, limit: 50 };
  for (let i = 1; i < argv.length; i++) {
    const arg = argv[i];
    const next = () => argv[++i] ?? "";
    if (arg === "--json" || arg === "--output=json") opts.json = true;
    else if (arg === "--follow" || arg === "-f") opts.follow = true;
    else if (arg === "--all" || arg === "-a") opts.all = true;
    else if (arg === "--limit") opts.limit = Math.min(100, Math.max(1, Number(next()) || 50));
    else if (arg.startsWith("--limit=")) opts.limit = Math.min(100, Math.max(1, Number(arg.slice(8)) || 50));
    else if (arg === "--level") opts.level = next().split(",").map((s) => s.trim()).filter(Boolean);
    else if (arg.startsWith("--level=")) opts.level = arg.slice(8).split(",").map((s) => s.trim()).filter(Boolean);
    else if (arg === "--context") opts.context = next().split(",").map((s) => s.trim()).filter(Boolean);
    else if (arg.startsWith("--context=")) opts.context = arg.slice(10).split(",").map((s) => s.trim()).filter(Boolean);
    else if (arg === "--contains") opts.contains = next();
    else if (arg.startsWith("--contains=")) opts.contains = arg.slice(11);
  }
  return opts;
}

function readDiskLogs(logFile: string, opts: LogsOptions, sessionId?: string, sinceSeq?: number): RuntimeEvent[] {
  const lines: string[] = [];
  for (const file of [`${logFile}.1`, logFile]) {
    if (existsSync(file)) lines.push(...readFileSync(file, "utf-8").split("\n").filter(Boolean));
  }
  const events: RuntimeEvent[] = [];
  for (const line of lines) {
    try {
      const event = JSON.parse(line) as RuntimeEvent;
      if (sessionId && event.sessionId !== sessionId) continue;
      if (sinceSeq != null && event.seq <= sinceSeq) continue;
      if (opts.level?.length && !opts.level.includes(event.level)) continue;
      if (opts.context?.length && !opts.context.includes(event.context)) continue;
      if (opts.contains && !event.message.toLowerCase().includes(opts.contains.toLowerCase())) continue;
      events.push(event);
    } catch {
      // skip partial line
    }
  }
  return sinceSeq == null ? events.slice(-opts.limit) : events;
}

function formatEvent(event: Record<string, unknown>, json: boolean): string {
  if (json) return JSON.stringify(event);
  const loc = event.location ? ` (${event.location})` : event.url ? ` (${event.url})` : "";
  return `[${event.context}] ${String(event.level).toUpperCase()} ${event.message}${loc}`;
}

async function callMcpQueryEvents(
  mcpUrl: string,
  opts: LogsOptions,
  since: number | "current_build" | "all"
): Promise<{ events: Array<Record<string, unknown>>; lastSeq: number }> {
  const res = await fetch(mcpUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: Date.now(),
      method: "tools/call",
      params: {
        name: "query_events",
        arguments: {
          since,
          level: opts.level ?? (opts.all ? ["debug", "log", "info", "warn", "error"] : ["error", "warn", "info", "log"]),
          context: opts.context,
          contains: opts.contains,
          limit: opts.limit,
          format: "compact",
        },
      },
    }),
    signal: AbortSignal.timeout(3000),
  });
  const rpc = (await res.json()) as { result?: { content?: Array<{ text?: string }> } };
  const text = rpc.result?.content?.[0]?.text;
  if (!text) throw new Error("Invalid query_events response");
  const data = JSON.parse(text) as { events: Array<Record<string, unknown>>; lastSeq: number };
  return { events: data.events ?? [], lastSeq: data.lastSeq ?? 0 };
}

export async function runLogs(root: string, argv: string[], outputRoot = ".addfox"): Promise<void> {
  const opts = parseLogsArgs(argv);
  const session = await readSessionFile(getSessionFilePath(root, outputRoot));
  const logFile = getEventLogPath(root, outputRoot);
  const live = isSessionAlive(session) ? session : null;
  const print = (event: Record<string, unknown>) => console.log(formatEvent(event, opts.json));
  let cursor = 0;
  let diskVersion = "";
  const diskStamp = () => {
    const info = statSync(logFile, { throwIfNoEntry: false });
    return info ? `${info.ino}:${info.size}:${info.mtimeMs}` : "";
  };
  if (live?.mcpUrl) {
    const initial = await callMcpQueryEvents(live.mcpUrl, opts, opts.all ? "all" : "current_build");
    initial.events.forEach(print);
    cursor = initial.lastSeq;
  } else {
    diskVersion = diskStamp();
    const events = readDiskLogs(logFile, opts, live?.sessionId);
    if (!events.length && !opts.json && !live) console.log("No logs found (no active session).");
    for (const event of events) {
      print({ ...event });
      cursor = event.seq;
    }
  }

  if (!opts.follow || !live) return;
  await new Promise<void>((resolve) => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const stop = () => {
      stopped = true;
      clearTimeout(timer);
      process.off("SIGINT", stop);
      resolve();
    };
    const poll = async () => {
      try {
        const current = await readSessionFile(getSessionFilePath(root, outputRoot));
        if (stopped) return;
        if (isSessionAlive(current) && current.sessionId === live.sessionId && current.mcpUrl) {
          const batch = await callMcpQueryEvents(current.mcpUrl, opts, cursor).catch(() => null);
          if (!batch) {
            // MCP may briefly be offline during a config rebuild. Retry against the next session snapshot.
            timer = setTimeout(poll, 1000);
            return;
          }
          if (stopped) return;
          batch.events.forEach(print);
          const more = batch.lastSeq > cursor && batch.events.length === opts.limit;
          cursor = Math.max(cursor, batch.lastSeq);
          timer = setTimeout(poll, more ? 0 : 1000);
          return;
        }
        const stamp = diskStamp();
        if (stamp !== diskVersion) {
          diskVersion = stamp;
          for (const event of readDiskLogs(logFile, opts, live.sessionId, cursor)) {
            print({ ...event });
            cursor = event.seq;
          }
        }
        if (!isSessionAlive(current) || current.sessionId !== live.sessionId) return stop();
        timer = setTimeout(poll, 1000);
      } catch {
        stop();
      }
    };
    timer = setTimeout(poll, 1000);
    process.once("SIGINT", stop);
  });
}
