import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";

const pnpm = (...args) => execFileSync(process.execPath, [process.env.npm_execpath, ...args], {
  stdio: "inherit",
});
const dir = mkdtempSync(".addfox-version-");
try {
  const plan = join(dir, "plan.json");
  pnpm("exec", "changeset", "status", "--output", plan);
  const { releases } = JSON.parse(readFileSync(plan, "utf8"));
  for (const { name, type, oldVersion, newVersion } of releases) {
    if (type === "none" && newVersion === oldVersion) continue;
    const next = oldVersion.replace(/\d+$/, n => String(Number(n) + 1));
    if (type !== "patch" || newVersion !== next) {
      throw new Error(`Only patch releases are allowed. Fix ${name} (${oldVersion} → ${newVersion}) before versioning.`);
    }
  }
  pnpm("exec", "changeset", "version");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
