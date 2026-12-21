import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { AddfoxSessionInfo } from "./types.js";

export function getSessionFilePath(root: string, outputRoot = ".addfox"): string {
  return join(root, outputRoot, "session.json");
}

export function getEventLogPath(root: string, outputRoot = ".addfox"): string {
  return join(root, outputRoot, "logs.ndjson");
}

const pendingWrites = new Map<string, Promise<void>>();

export function writeSessionFile(filePath: string, session: AddfoxSessionInfo): Promise<void> {
  const payload = JSON.stringify({ ...session, updatedAt: new Date().toISOString() }, null, 2);
  const previous = pendingWrites.get(filePath) ?? Promise.resolve();
  const next = previous.catch(() => {}).then(async () => {
    await mkdir(dirname(filePath), { recursive: true });
    const tmp = `${filePath}.${randomUUID()}.tmp`;
    try {
      await writeFile(tmp, payload + "\n", { mode: 0o600, flag: "wx" });
      await rename(tmp, filePath);
    } finally {
      await unlink(tmp).catch(() => {});
    }
  }).finally(() => {
    if (pendingWrites.get(filePath) === next) pendingWrites.delete(filePath);
  });
  pendingWrites.set(filePath, next);
  return next;
}

export async function readSessionFile(filePath: string): Promise<AddfoxSessionInfo | null> {
  try {
    const raw = await readFile(filePath, "utf-8");
    return JSON.parse(raw) as AddfoxSessionInfo;
  } catch {
    return null;
  }
}

export function isProcessAlive(pid: number): boolean {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return (err as NodeJS.ErrnoException)?.code === "EPERM";
  }
}

export function isSessionAlive(session: AddfoxSessionInfo | null): session is AddfoxSessionInfo {
  return Boolean(session && session.status !== "stopped" && isProcessAlive(session.pid));
}
