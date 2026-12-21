import { createServer } from "node:net";

export function isPortAvailable(port: number, host = "127.0.0.1"): Promise<boolean> {
  return new Promise((resolve) => {
    const server = createServer();
    server.once("error", () => resolve(false));
    server.listen(port, host, () => {
      server.close(() => resolve(true));
    });
  });
}

/** Find an available port starting at `preferredPort` (inclusive). */
export async function findAvailablePort(
  preferredPort: number,
  host = "127.0.0.1",
  maxAttempts = 20
): Promise<number> {
  for (let port = preferredPort; port < preferredPort + maxAttempts && port <= 65535; port++) {
    if (await isPortAvailable(port, host)) return port;
  }
  throw new Error(`No available port found in range ${preferredPort}-${preferredPort + maxAttempts - 1}`);
}
