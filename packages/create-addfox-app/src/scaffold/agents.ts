import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import type { PackageManager } from "@addfox/pkg-manager";
import { getExecCommand, getRunCommand } from "@addfox/pkg-manager";
import type { Framework, Language, StyleEngine } from "../template/catalog.ts";

export interface AgentsMdOptions {
  projectName: string;
  framework: Framework;
  language: Language;
  styleEngine: StyleEngine;
  packageManager: PackageManager;
  entries: string[];
  hasTests?: boolean;
}

export function generateAgentsMd(options: AgentsMdOptions): string {
  const configFile = options.language === "ts" ? "addfox.config.ts" : "addfox.config.js";
  const execCmd = getExecCommand(options.packageManager);
  const devCmd = getRunCommand(options.packageManager, "dev");
  const buildCmd = getRunCommand(options.packageManager, "build");
  const testCmd = getRunCommand(options.packageManager, "test");
  const entryList =
    options.entries.length > 0 && !options.entries.includes("__all__")
      ? options.entries.map((e) => `\`app/${e}/\``).join(", ")
      : "`app/background/`, `app/content/`, `app/popup/`, `app/options/`, `app/sidepanel/`, `app/devtools/`";

  const commands = [
    `- \`${devCmd}\` — Start Rsbuild dev server, launch browser, enable HMR, and record runtime events to \`.addfox/logs.ndjson\``,
    `- \`${execCmd} addfox dev --mcp\` — Start dev server with local Streamable HTTP MCP server (\`http://127.0.0.1:23334/mcp\`) and loopback CDP endpoint`,
    `- \`${execCmd} addfox logs --json\` — Read recorded runtime events as pure NDJSON (works with plain \`addfox dev\`)`,
    `- \`${execCmd} addfox mcp init\` — Refresh \`.mcp.json\` with the live MCP endpoint from \`.addfox/session.json\``,
    `- \`${buildCmd}\` — Production build to \`.addfox/extension/extension-<browser>\``,
    ...(options.hasTests ? [`- \`${testCmd}\` — Run Rstest test suite`] : []),
  ].join("\n");

  return `# AGENTS.md

Guidance for AI coding agents (Claude Code, Cursor, Codex, Antigravity, Windsurf, Kimi Code, etc.) working on **${options.projectName}**, a browser extension built with [Addfox](https://addfox.dev).

## 1. First-Time Setup — Always Use Addfox Official Skills

This project was scaffolded with \`AGENTS.md\` and \`.mcp.json\` (pointing to \`http://127.0.0.1:23334/mcp\`) already configured. Before making any code or config changes, install the official Addfox skill library (if not already installed during scaffolding) so \`addfox-best-practices\` is active:

\`\`\`bash
${execCmd} skills add addfox/skills
\`\`\`

If the dev server started on a non-default MCP port, run \`${execCmd} addfox mcp init\` to refresh \`.mcp.json\` from the live session.

## 2. Mandatory Closed-Loop Development Workflow

For every feature, refactor, or bug fix, follow this closed loop (details in \`addfox-best-practices\` → \`rules/dev-mcp-loop.md\`):

0. **Check MCP Applicability**: Use Addfox MCP for API/permission lookups, manifest/storage/DOM inspection, runtime/network debugging, and live reload verification — skip it for pure CSS/UI tweaks, type/doc-only edits, production builds (\`${buildCmd}\`), automated test runs, and store/security reviews. Confirm this project is Addfox-based and the installed \`addfox\` version is **\`>= 0.2.10\`** (MCP is provided by \`@addfox/mcp\`); on older versions, upgrade Addfox or fall back to \`--debug\` + \`.addfox/error.md\`.
1. **Start Local MCP Server**: Run \`${execCmd} addfox dev --mcp\` (\`http://127.0.0.1:23334/mcp\`, plus loopback CDP) if not already running. Always read actual endpoints from \`.addfox/session.json\` (\`mcpUrl\`, \`cdpUrl\`), since busy ports auto-increment.
2. **Handshake & Pre-Edit MCP Tools**:
   - Call \`get_session\` to record \`buildId\` and \`lastSeq\`, confirm \`compile.status === "ready"\`, and check browser attachment.
   - Adding/modifying \`chrome.*\` / \`browser.*\` APIs → call \`query_extension_docs\` first (live official docs + \`projectCheck\` missing permissions/entries + MV3/Firefox notes).
   - Editing \`${configFile}\`, \`manifest\`, permissions, or entries → call \`inspect_extension({ target: "manifest" })\`.
   - Debugging build/runtime errors → call \`query_events({ level: ["error", "warn"] })\` and record \`lastSeq\` as your cursor.
3. **Edit Code & Config**: Apply changes in \`${configFile}\` and \`app/*\`.
4. **Reload Extension**: Poll \`get_session\` until the build ID advances with \`compile.status === "ready"\` and \`compile.buildErrors: []\`. If automatic reload did not apply the change, call \`control_extension({ action: "reload", reloadKind })\` (\`reload-extension\` for background, \`toggle-extension\` for manifest/permissions, \`toggle-extension-refresh-page\` for content scripts).
5. **Verify & Self-Heal Loop**:
   - Call \`query_events({ since: cursor, level: ["debug", "log", "info", "warn", "error"] })\` (note: \`query_events\` defaults to \`error\`/\`warn\` only) and \`get_session\` (\`buildErrors: []\`).
   - Assert persisted state and rendered DOM with \`inspect_extension({ target: "storage" | "dom" })\`.
   - For real user gestures (toolbar click for \`activeTab\`), screenshots, or service worker inspection, attach \`chrome-devtools-mcp --browserUrl <cdpUrl>\` or Playwright \`chromium.connectOverCDP(cdpUrl)\`.
   - If any error exists, diagnose (via \`query_extension_docs\` / \`addfox-debugging\`), fix, and repeat Steps 2–5 until clean.
6. **Automated Testing Gate** (\`addfox-testing\`):
   - **Unit tests**: Add/run Rstest tests via \`${execCmd} addfox test\` (configured under \`test\` in \`${configFile}\`) for business logic and mocked \`chrome.*\` handlers.
   - **E2E tests**: For user-facing or cross-context flows, build with \`${execCmd} addfox build --no-open\` and run Playwright extension-loading tests against \`.addfox/extension/extension-chromium\`. Note: Playwright \`context.route()\` does not intercept MV3 service worker \`fetch\`; use a local mock HTTP server for deterministic network tests.

## 3. Project Stack & Conventions

- **Framework**: Addfox (Rsbuild-based MV3 browser extension framework)
- **UI / Language / Style**: ${options.framework} · ${options.language.toUpperCase()} · ${options.styleEngine}
- **Unified Config**: \`${configFile}\` (controls \`manifest\`, \`plugins\`, \`browser\`, \`buildCache\`, \`hotReload\`, \`test\`, \`zip\`)
- **Convention Entries**: ${entryList}
  - Addfox auto-discovers reserved folders under \`app/\` and wires them into \`manifest.json\`. Avoid manual \`entry\` overrides unless adding a custom page.
  - Static assets (icons, \`_locales\`, static HTML) live in \`public/\` and are copied to the build output root.
- **Build Output**: \`.addfox/extension/extension-chromium\` (or \`extension-firefox\`). Never edit generated files under \`.addfox/\`.

## 4. Live Dev & Local MCP Server (\`--mcp\`, \`addfox >= 0.2.10\`)

When developing or debugging with a running browser (and MCP is warranted per Step 0 above), start Addfox with \`--mcp\` (binds strictly to \`127.0.0.1\`; add \`--headless\` for CI):

\`\`\`bash
${execCmd} addfox dev --mcp
\`\`\`

Available MCP tools:
- \`get_session\` — Handshake with Addfox version, \`sessionId\`, \`buildId\`, compile state/errors, \`browserAttached\`, \`cdpUrl\`, and event counts.
- \`query_events\` — Unified console / uncaught error / failed network events across all contexts. Filter with \`kind\`, \`level\` (defaults to \`["error", "warn"]\`), \`context\`, \`contains\`, \`since\`, \`limit\`, \`format\`, \`clear\`.
- \`inspect_extension\` — Inspect \`manifest\` (resolved manifest + entries), \`storage\` (\`chrome.storage\`), or \`dom\` (rendered DOM of an extension surface or content script).
- \`control_extension\` — Execute \`reload\`, \`clear_events\`, \`open_surface\` (popup/options/sidepanel), or \`set_storage\`, waiting for browser ACK.
- \`query_extension_docs\` — **Call this before implementing Chrome/WebExtension APIs.** Fetches live official \`developer.chrome.com\` / MDN docs, checks missing permissions & entries against this project's \`manifest.json\` (\`projectCheck\`), and surfaces MV3/Firefox compatibility caveats.

Control WebSocket handshakes and event ingestion require the random \`sessionToken\` stored in \`.addfox/session.json\` (\`0600\` on POSIX); web-page origins are rejected. In non-TTY environments, interactive terminal shortcuts (\`r\`/\`o\`) are disabled automatically so stdin EOF never exits the dev server.

## 5. AI Context & Log Files (\`.addfox/\`)

Addfox automatically maintains machine-readable files during dev/build:
- \`.addfox/llms.txt\` — High-level project overview and entry index (read first when orienting).
- \`.addfox/meta.md\` — Resolved manifest, permissions, and entry source → output mapping.
- \`.addfox/error.md\` — Latest captured runtime error stack and context (when \`debug\` is enabled).
- \`.addfox/logs.ndjson\` — Bounded runtime event log written on every \`addfox dev\` (5 MB rotation; query via \`addfox logs --json\`).
- \`.addfox/session.json\` — Live session descriptor (\`sessionId\`, \`sessionToken\`, \`buildId\`, \`compileStatus\`, \`mcpUrl\`, \`cdpUrl\`, \`pid\`).

## 6. Manifest V3 & Security Guardrails

- **Service Worker Lifecycle**: \`background\` is an ephemeral MV3 Service Worker. Do not rely on in-memory globals or \`localStorage\`—persist state in \`chrome.storage.local\` / \`chrome.storage.session\`, and use \`chrome.alarms\` instead of \`setInterval\`.
- **Top-Level Listeners**: Register \`chrome.runtime.onMessage\`, \`chrome.runtime.onInstalled\`, \`chrome.webRequest\`, etc. synchronously at top level.
- **Content UI Isolation**: Prefer \`defineShadowContentUI\` or \`defineIframeContentUI\` from \`@addfox/utils\` (each returns a mount function \`() => Element | ShadowRoot\`) so page CSS never leaks into injected UI.
- **Least-Privilege Permissions**: Only declare required \`permissions\` and \`host_permissions\` in \`${configFile}\`. After adding new permissions, reload with \`toggle-extension\` so Chrome applies the updated manifest.
- **Secrets & Env Vars**: Only \`ADDFOX_PUBLIC_*\` variables are exposed to client entries; keep private secrets out of client bundles.

## 7. Commands

${commands}
`;
}

export function writeAgentsMd(root: string, options: AgentsMdOptions): string {
  const filePath = resolve(root, "AGENTS.md");
  writeFileSync(filePath, generateAgentsMd(options), "utf-8");
  return filePath;
}
