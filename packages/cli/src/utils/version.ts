import { resolve, dirname } from "path";
import { existsSync, readFileSync } from "fs";
import { fileURLToPath } from "url";
import { createRequire } from "module";

const require = createRequire(import.meta.url);

function readPackageVersion(pkgPath: string): string {
  try {
    const pkg = JSON.parse(readFileSync(pkgPath, "utf-8")) as { version?: string };
    return pkg.version ?? "?";
  } catch {
    return "?";
  }
}

/** Get addfox CLI package version. */
export function getVersion(): string {
  try {
    const pkgPath = resolve(
      dirname(fileURLToPath(import.meta.url)),
      "..",
      "package.json"
    );
    return readPackageVersion(pkgPath) || "0.0.0";
  } catch {
    return "0.0.0";
  }
}

/** Get @rsbuild/core version actually resolved by @addfox/cli (falling back to project root). */
export function getRsbuildVersion(projectRoot: string): string {
  const cliDir = dirname(fileURLToPath(import.meta.url));
  const candidates = [
    () => {
      try {
        return require.resolve("@rsbuild/core/package.json", {
          paths: [resolve(cliDir, ".."), resolve(cliDir, "..", "..")],
        });
      } catch {
        return null;
      }
    },
    () => {
      const p = resolve(projectRoot, "node_modules", "@rsbuild", "core", "package.json");
      return existsSync(p) ? p : null;
    },
    () => {
      try {
        return require.resolve("@rsbuild/core/package.json", { paths: [projectRoot] });
      } catch {
        return null;
      }
    },
  ];
  for (const getPath of candidates) {
    const pkgPath = getPath();
    if (!pkgPath) continue;
    return readPackageVersion(pkgPath);
  }
  return "?";
}

function parseSemverTuple(raw: string): [number, number, number] | null {
  const match = raw.match(/(\d+)\.(\d+)\.(\d+)/);
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

/** Return true when `actual` semver is strictly lower than `minimum`. */
export function isVersionBelow(actual: string, minimum: string): boolean {
  const a = parseSemverTuple(actual);
  const m = parseSemverTuple(minimum);
  if (!a || !m) return false;
  if (a[0] !== m[0]) return a[0] < m[0];
  if (a[1] !== m[1]) return a[1] < m[1];
  return a[2] < m[2];
}

/** Read the minimum @rsbuild/core version expected by @addfox/cli from its package.json. */
export function getExpectedRsbuildVersion(): string | null {
  try {
    const pkgPath = resolve(dirname(fileURLToPath(import.meta.url)), "..", "package.json");
    const pkg = JSON.parse(readFileSync(pkgPath, "utf-8")) as {
      dependencies?: Record<string, string>;
      peerDependencies?: Record<string, string>;
    };
    const range = pkg.dependencies?.["@rsbuild/core"] ?? pkg.peerDependencies?.["@rsbuild/core"];
    if (!range) return null;
    const match = range.match(/(\d+\.\d+\.\d+)/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}
