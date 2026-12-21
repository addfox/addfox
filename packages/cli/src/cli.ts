#!/usr/bin/env node
import { resolve } from "path";
import { existsSync, watch } from "fs";
import { randomBytes, randomUUID } from "node:crypto";
import type { RsbuildConfig } from "@rsbuild/core";
import { runPipeline, type PipelineOptions } from "./pipeline/index.ts";
import { getLoadEnvPrefixes, formatDevServerDisplayUrl, resolveDevHmrHosts } from "./pipeline/Pipeline.ts";
import { parseCliArgs } from "./cli/index.ts";
import { resolveDevExperiments, resolveKeepBrowserProfile } from "./cli/args.ts";
import {
  wrapAddfoxOutput,
  getRawWrites,
  setOutputPrefixRsbuild,
  setOutputPrefixAddfox,
  zipDist,
  getVersion,
  getRsbuildVersion,
  getExpectedRsbuildVersion,
  isVersionBelow,
  getDistSizeSync,
  formatBytes,
  isSourceMapEnabled,
  getSourceMapLabel,
  getBuildOutputSize,
} from "./utils/index.ts";
import { runTest, runLogs, runMcp } from "./commands/index.ts";
import {
  log,
  logDone,
  logDoneTimed,
  logDoneWithValue,
  isVerboseLogEnabled,
  setAddfoxLoggerRawWrites,
  startLoading,
  warn,
  error,
  formatError,
  exitWithError,
  AddfoxError,
  ADDFOX_ERROR_CODES,
  findAvailablePort,
  writeSessionFile,
  readSessionFile,
  getSessionFilePath,
  type AddfoxSessionInfo,
} from "@addfox/common";
import {
  CONFIG_FILES,
  getManifestRecordForTarget,
  getResolvedConfigFilePath,
  clearConfigCache,
  resolveAddfoxConfig,
} from "@addfox/core";
import type { PipelineContext, AddfoxResolvedConfig, BrowserTarget, LaunchTarget } from "@addfox/core";
import {
  launchBrowserOnly,
  startWebSocketServer,
  notifyReload,
  setFirefoxReloadHandler,
  getFirefoxRdpPort,
  reloadFirefoxAddonViaRdp,
  getRuntimeErrors,
  clearRuntimeErrors,
  registerCleanupHandlers,
  cleanup as cleanupBrowserResources,
  getEventStore,
  setCurrentBuildId,
  isBrowserAttached,
  sendControlCommand,
  getWebSocketPort,
  type DebugServerOpts,
  type WsServerMode,
} from "@addfox/rsbuild-plugin-extension-hmr";
import { HMR_WS_PORT } from "@addfox/core";
import {
  startAddfoxMcpServer,
  DEFAULT_MCP_PORT,
  type AddfoxMcpServerHandle,
  type DevCompileState,
} from "@addfox/mcp";

const root = process.cwd();

/** ANSI light purple for Rsbuild branding (256 color 141). */
const PURPLE = "\x1b[38;5;141m";
const RESET = "\x1b[0m";

function hasConfigFile(): boolean {
  return CONFIG_FILES.some((file) => existsSync(resolve(root, file)));
}

function printHelp(): void {
  const version = getVersion();
  console.log(`
  addfox v${version}

  Build tool for browser extensions

  Usage:
    addfox <command> [options]

  Commands:
    create [project-name]      Create a new addfox extension project
    dev                        Start development server with HMR
    build                      Build for production
    test                       Run tests with rstest (unit + optional E2E); forwards args to rstest
    logs                       Query runtime logs recorded during dev
    mcp init                   Write or update .mcp.json for the local MCP server

  Options:
    -b, --browser <browser>    Target/launch browser (chromium | firefox | zen | chrome | edge | brave | ...)
    --keep-browser-profile             Keep browser profile between launches (default: fresh profile each run)
    --no-keep-browser-profile          Use a fresh browser profile for current run (default behavior)
    -c, --cache, --no-cache    Deprecated aliases for --keep-browser-profile / --no-keep-browser-profile
    -r, --report               Enable Rsdoctor build report (opens analysis after build)
    --port <port>              Rsbuild dev server port (default 3000)
    --no-open                  Do not auto-open browser (dev/build)
    --debug                    Enable debug mode
    --mcp / --no-mcp           Start or disable the local MCP server in dev (default port 23334)
    --mcp-port <port>          Custom port for the local MCP server (implies --mcp)
    --cdp / --no-cdp           Expose loopback CDP port for chrome-devtools-mcp / Playwright (default: on with --mcp)
    --cdp-port <port>          Custom loopback CDP port (default 19222, auto-increments if busy; implies --cdp)
    --headless / --no-headless Run Chromium or Firefox with or without a window in dev
    --help                     Show this help message
    --version                  Show version number
`);
}

// ─── Resolve options from CLI args and config ───

interface ResolvedCliOptions {
  /** Manifest/build target: chromium vs firefox (from -b/--browser, normalized by parser). */
  browser: BrowserTarget;
  /** Which executable to launch in dev (chrome/edge/brave/firefox/...); distinct from browser. */
  launch: LaunchTarget;
  /** True when -b/--browser was explicitly provided. */
  browserSpecified: boolean;
  /** Resolved browser profile retention for this run. */
  keepBrowserProfile: boolean;
  report: boolean | Record<string, unknown>;
  debug: boolean;
  /** When false, do not auto-open browser. */
  open: boolean;
  /** Rsbuild dev server port from --port. */
  devServerPort?: number;
  /** Enable local MCP server in dev mode (--mcp / --mcp-port). */
  mcp: boolean;
  /** Optional port for the local MCP server. */
  mcpPort?: number;
  /** Expose loopback CDP port for external browser automation. */
  cdp: boolean;
  /** Optional preferred CDP port. */
  cdpPort?: number;
  /** Launch Chromium or Firefox headless in dev. */
  headless: boolean;
}

function resolveOptions(argv: string[], config: AddfoxResolvedConfig): ResolvedCliOptions {
  const parsed = parseCliArgs(argv);
  // Parser maps -b/--browser into both: browser = chromium|firefox, launch = chrome|edge|firefox|...
  // (e.g. -b edge => browser=chromium, launch=edge). No overlap: browser for manifest, launch for dev open.

  const browser = parsed.browser ?? "chromium";
  const launch = parsed.launch ?? (browser === "firefox" ? "firefox" : "chrome");

  // Deprecation warnings (still honored during the deprecation window)
  if (parsed.cache !== undefined) {
    warn("`-c/--cache` and `--no-cache` are deprecated; use `--keep-browser-profile` / `--no-keep-browser-profile` instead.");
  }
  if (config.cache !== undefined) {
    warn("Config `cache` is deprecated; use `keepBrowserProfile` (or `browser.<name>.keepBrowserProfile`) instead.");
  }
  if (config.browserPath && Object.keys(config.browserPath).length > 0) {
    warn(
      'Config `browserPath` is deprecated; migrate to `browser.<name>.path`, e.g. `browser: { chrome: { path: "..." } }`.'
    );
  }

  // keepBrowserProfile precedence: CLI --keep-browser-profile > browser.<name>.keepBrowserProfile
  //   > top-level keepBrowserProfile > deprecated cache (CLI, then config) > false
  const keepBrowserProfile = resolveKeepBrowserProfile({
    cli: parsed.keepBrowserProfile,
    perBrowser: config.browser?.[launch]?.keepBrowserProfile,
    config: config.keepBrowserProfile,
    cliCache: parsed.cache,
    configCache: config.cache,
  });

  // CLI overrides config: --debug takes precedence over config.debug.
  // When --mcp is enabled, auto-enable debug error monitoring unless explicitly set to false in config.
  const experiments = resolveDevExperiments(parsed, config.experiments);
  const debug = parsed.debug ?? config.debug ?? experiments.mcp;

  return {
    browser,
    launch,
    browserSpecified: parsed.browserSpecified ?? false,
    keepBrowserProfile,
    report: parsed.report ?? false,
    debug,
    open: parsed.open ?? true,
    devServerPort: parsed.port,
    ...experiments,
  };
}

async function fetchCdpWebSocketUrl(port: number, timeoutMs = 4000): Promise<string | undefined> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`, {
        signal: AbortSignal.timeout(600),
      });
      if (res.ok) {
        const info = (await res.json()) as { webSocketDebuggerUrl?: string };
        if (info.webSocketDebuggerUrl) return info.webSocketDebuggerUrl;
      }
    } catch {
      // Browser may still be starting up
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  return undefined;
}

// ─── Shared Rsbuild instance creation ───

async function createRsbuildInstance(ctx: PipelineContext) {
  setOutputPrefixRsbuild();
  const { createRsbuild } = await import("@rsbuild/core");
  const rsbuild = await createRsbuild({
    rsbuildConfig: ctx.rsbuild,
    cwd: ctx.root,
    loadEnv: {
      cwd: ctx.root,
      prefixes: getLoadEnvPrefixes(ctx.config),
    },
  });

  if (ctx.isDev) {
    let sizeLogged = false;
    rsbuild.addPlugins([
      {
        name: "addfox-log-size",
        setup(api) {
          api.onAfterDevCompile(async () => {
            if (sizeLogged) return;
            sizeLogged = true;
            const devDistDir = (rsbuild.context as { distPath?: string } | undefined)?.distPath ?? ctx.distPath;
            logExtensionSize(devDistDir, ctx.rsbuild);
          });
        },
      },
    ]);
  }

  return rsbuild;
}

/** Log extension size info to terminal. */
function logExtensionSize(distDir: string, rsbuildConfig: RsbuildConfig): void {
  const size = getDistSizeSync(distDir);
  if (size < 0) return;
  const sizeStr = formatBytes(size);
  const suffix = getSourceMapLabel(rsbuildConfig as Parameters<typeof getSourceMapLabel>[0]);
  logDoneWithValue("Extension size:", sizeStr + suffix);
}

// ─── addfox.config file watcher ───

const ADDFOX_CONFIG_DEBOUNCE_MS = 300;

/**
 * Watch addfox.config file; on change, run onRestart (e.g. close dev server and re-run dev in-process).
 * Returns the watcher so caller can close it before restarting.
 */
function watchAddfoxConfig(
  configPath: string,
  onRestart: () => void | Promise<void>
): { close: () => void } {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const run = (): void => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      Promise.resolve(onRestart()).catch((e) => {
        error(formatError(e));
        exitWithError(e);
      });
    }, ADDFOX_CONFIG_DEBOUNCE_MS);
  };
  try {
    const watcher = watch(configPath, { persistent: true }, (eventType, filename) => {
      if (filename && (eventType === "change" || eventType === "rename")) run();
    });
    return { close() { try { watcher.close(); } catch { /* ignore */ } } };
  } catch {
    return { close() {} };
  }
}

// ─── Dev shutdown (Ctrl+C / SIGTERM) ───

type DevServerHandle = { server?: { close?: () => Promise<unknown> | void } } | null;

/** Current dev server, updated on each (re)start so the signal handler always targets the live one. */
let activeDevServer: DevServerHandle = null;
let activeMcpServer: AddfoxMcpServerHandle | null = null;
let activeSessionInfo: AddfoxSessionInfo | null = null;
let activeSessionFilePath: string | null = null;
let devSignalsRegistered = false;
let devShutdownStarted = false;

async function markSessionStopped(): Promise<void> {
  if (!activeSessionInfo || !activeSessionFilePath) return;
  activeSessionInfo.status = "stopped";
  await writeSessionFile(activeSessionFilePath, activeSessionInfo).catch(() => {});
}

/** Force the terminal to release immediately if a graceful close stalls (e.g. browser-held HMR sockets on Windows). */
const DEV_SHUTDOWN_TIMEOUT_MS = 2000;

async function closeDevServerWithTimeout(server: DevServerHandle): Promise<void> {
  if (!server?.server?.close) return;
  await Promise.race([
    Promise.resolve(server.server.close()).catch(() => {}),
    new Promise<void>((resolve) => setTimeout(resolve, DEV_SHUTDOWN_TIMEOUT_MS)),
  ]);
}

async function shutdownDev(code: number): Promise<void> {
  if (devShutdownStarted) return;
  devShutdownStarted = true;
  const forceTimer = setTimeout(() => process.exit(code), DEV_SHUTDOWN_TIMEOUT_MS);
  if (typeof forceTimer.unref === "function") forceTimer.unref();
  try {
    await markSessionStopped();
    // Kill browser + close WS/HTTP (port 23333) + restore stdin before waiting
    // on Rsbuild, otherwise browser-held HMR sockets can stall server.close().
    await cleanupBrowserResources().catch(() => {});
    if (activeMcpServer) {
      await activeMcpServer.close().catch(() => {});
      activeMcpServer = null;
    }
    await closeDevServerWithTimeout(activeDevServer);
  } finally {
    process.exit(code);
  }
}

/** Register SIGINT/SIGTERM once; recursive runDev (config restart) must not stack handlers. */
function registerDevSignalHandlers(): void {
  if (devSignalsRegistered) return;
  devSignalsRegistered = true;
  process.on("SIGINT", () => { void shutdownDev(0); });
  process.on("SIGTERM", () => { void shutdownDev(0); });
}

// ─── Dev / Build commands ───

/** Dev mode: auto-restart dev server on addfox.config change. */
async function runDev(root: string, argv: string[], previous?: AddfoxSessionInfo): Promise<void> {
  registerDevSignalHandlers();
  registerCleanupHandlers();

  // Load config first to get defaults
  const { config, baseEntries, entries } = resolveAddfoxConfig(root);
  
  const resolved = resolveOptions(argv, config);
  const hotReloadConfig = config.hotReload;
  const hotReloadOpts =
    typeof hotReloadConfig === "object" && hotReloadConfig !== null ? hotReloadConfig : undefined;
  // The browser and reload manager outlive a config rebuild.
  const wsPort = previous?.wsPort ?? hotReloadOpts?.wsPort ?? (await findAvailablePort(HMR_WS_PORT));
  if (hotReloadOpts?.wsPort && hotReloadOpts.wsPort !== wsPort) {
    warn("Restart addfox dev to change the reload manager port.");
  }
  const isGecko = resolved.launch === "firefox" || resolved.launch === "zen";
  const cdpPort =
    !isGecko && resolved.cdp && resolved.open ? previous?.cdpPort ?? await findAvailablePort(resolved.cdpPort ?? 19222) : undefined;
  const sessionToken = previous?.sessionToken ?? randomBytes(24).toString("hex");
  // Mutable bag passed to the HMR plugin; filled with the dev server URL once
  // startDevServer resolves so the plugin can print it in the shortcuts block.
  const devServerInfo: { url?: string } = {};
  let devServerUrl: string | undefined;
  const options: PipelineOptions = {
    root,
    command: 'dev',
    ...resolved,
    sessionToken,
    config,
    baseEntries,
    entries,
    devServerInfo,
    wsPortOverride: wsPort,
    cdpPort,
  };
  const rsbuildReadyStart = performance.now();
  const ctx = await runPipeline(options);
  // Probe the actual bind address after resolving user Rsbuild overrides.
  if (ctx.rsbuild.server && ctx.rsbuild.server.port == null) {
    ctx.devServerPort = await findAvailablePort(3000, resolveDevHmrHosts(ctx.rsbuild).serverHost);
    ctx.rsbuild.server.port = ctx.devServerPort;
  }
  process.env.NODE_ENV = ctx.isDev ? "development" : "production";
  const rsbuild = await createRsbuildInstance(ctx);
  // Step timing hidden by default; ADDFOX_VERBOSE=1 re-enables for troubleshooting
  if (isVerboseLogEnabled()) {
    logDoneTimed("Rsbuild ready", Math.round(performance.now() - rsbuildReadyStart));
  }

  const wsStartTime = performance.now();
  const hotReload = ctx.config.hotReload;
  const hotReloadEnabled = hotReload !== false;
  const wsMode: WsServerMode = hotReloadEnabled ? "full" : "httpOnly";
  const sessionId = previous?.sessionId ?? randomUUID();
  const sessionFilePath = getSessionFilePath(root, ctx.config.outputRoot);
  activeSessionFilePath = sessionFilePath;
  const sessionInfo: AddfoxSessionInfo = {
    schemaVersion: 1,
    sessionId,
    sessionToken,
    pid: process.pid,
    status: "starting",
    root,
    distPath: ctx.distPath,
    browser: resolved.launch,
    buildId: previous?.buildId ?? 0,
    compileStatus: "compiling",
    wsPort,
    cdpPort,
    startedAt: previous?.startedAt ?? new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  activeSessionInfo = sessionInfo;
  let restarting = false;
  const persistSession = (patch?: Partial<AddfoxSessionInfo>): Promise<void> => {
    if (restarting || devShutdownStarted || activeSessionInfo !== sessionInfo) return Promise.resolve();
    Object.assign(sessionInfo, patch);
    return writeSessionFile(sessionFilePath, sessionInfo).catch(() => {});
  };
  await persistSession();
  const wsDebugOpts: DebugServerOpts = {
    debug: Boolean(ctx.config.debug),
    root: ctx.root,
    outputRoot: ctx.config.outputRoot,
    distPath: ctx.distPath,
    sessionId,
    sessionToken,
  };
  try {
    await startWebSocketServer(wsPort, wsStartTime, wsDebugOpts, wsMode);
    const actualWsPort = getWebSocketPort();
    if (actualWsPort && actualWsPort !== wsPort) {
      await persistSession({ wsPort: actualWsPort });
    }
  } catch (err: unknown) {
    error("Failed to start WebSocket server:", err);
  }

  // Firefox needs a temporary add-on reinstall to apply manifest changes.
  const reloadGecko = async () => {
    await reloadFirefoxAddonViaRdp(ctx.distPath);
    logDone(`${resolved.launch} addon reloaded via RDP`);
  };
  setFirefoxReloadHandler(isGecko && resolved.open ? reloadGecko : null);

  const configPath = getResolvedConfigFilePath(ctx.root);
  let devServerRef: Awaited<ReturnType<typeof rsbuild.startDevServer>> | null = null;
  let watcherRef: { close: () => void } | null = null;

  const onAddfoxConfigChange = async (): Promise<void> => {
    if (restarting || devShutdownStarted) return;
    restarting = true;
    if (watcherRef) { watcherRef.close(); watcherRef = null; }
    if (activeMcpServer) { await activeMcpServer.close().catch(() => {}); activeMcpServer = null; }
    if (devServerRef?.server?.close) await devServerRef.server.close();
    if (configPath) clearConfigCache(configPath);
    process.env.ADDFOX_CONFIG_RESTART = "1";
    try {
      if (!devShutdownStarted) await runDev(root, argv, sessionInfo);
    } finally {
      delete process.env.ADDFOX_CONFIG_RESTART;
    }
  };

  if (configPath) watcherRef = watchAddfoxConfig(configPath, onAddfoxConfigChange);
  const devServerStart = performance.now();
  // Track live compile state for the local MCP server (when --mcp is enabled).
  const compileState: DevCompileState = {
    status: "compiling",
    compileCount: sessionInfo.buildId,
    lastCompileMs: null,
    lastCompiledAt: null,
    buildErrors: [],
  };
  let compilePhaseStart = performance.now();

  // Loading for the first compile only; subsequent HMR recompiles stay silent.
  const compileLoading = startLoading("Compiling extension...");
  let firstCompileSeen = false;
  rsbuild.addPlugins([
    {
      name: "addfox-first-compile-loading",
      setup(api) {
        api.onBeforeDevCompile(() => {
          compileState.status = "compiling";
          compilePhaseStart = performance.now();
          void persistSession({ compileStatus: "compiling" });
        });
        // Attribute startup events to this build before the HMR plugin launches the browser.
        api.onAfterDevCompile({ order: "pre", handler: ({ stats }) => {
          compileState.compileCount += 1;
          setCurrentBuildId(compileState.compileCount);
          compileState.lastCompileMs = Math.round(performance.now() - compilePhaseStart);
          compileState.lastCompiledAt = new Date().toISOString();
          const hasErr = Boolean(stats?.hasErrors?.());
          if (hasErr) {
            compileState.status = "error";
            try {
              const json = stats?.toJson?.({ all: false, errors: true }) as
                | { errors?: { message?: string }[] }
                | undefined;
              compileState.buildErrors = (json?.errors ?? [])
                .map((e) => e?.message ?? String(e))
                .filter(Boolean);
            } catch {
              compileState.buildErrors = ["Compilation failed with errors"];
            }
          } else {
            compileState.status = "ready";
            compileState.buildErrors = [];
          }

          void persistSession({
            buildId: compileState.compileCount,
            compileStatus: compileState.status,
          });
          if (firstCompileSeen) return;
          firstCompileSeen = true;
          compileLoading.stop();
        } });
        if (previous && isGecko && hotReloadEnabled && getFirefoxRdpPort()) {
          let pending = true;
          api.onAfterDevCompile(async ({ stats }) => {
            if (!pending || stats?.hasErrors()) return;
            pending = false;
            await reloadGecko().catch(err => error("Firefox config reload failed:", err));
          });
        }
      },
    },
  ]);

  if (resolved.mcp) {
    const mcpPort = resolved.mcpPort ?? (await findAvailablePort(DEFAULT_MCP_PORT));
    try {
      activeMcpServer = await startAddfoxMcpServer(
        {
          version: getVersion(),
          root: ctx.root,
          outputRoot: ctx.config.outputRoot,
          distPath: ctx.distPath,
          browser: ctx.browser,
          launch: resolved.launch,
          debug: Boolean(ctx.config.debug),
          hotReload: hotReloadEnabled,
          entries: ctx.entries,
          sessionId,
          wsPort,
          cdpPort,
          getCdpUrl: () => sessionInfo.cdpUrl,
          resolveCdpUrl: async () => {
            if (sessionInfo.cdpUrl) return sessionInfo.cdpUrl;
            if (!cdpPort) return undefined;
            const url = await fetchCdpWebSocketUrl(cdpPort, 800);
            if (url) await persistSession({ cdpUrl: url });
            return url;
          },
          getBuildId: () => compileState.compileCount,
          getEventStore: () => getEventStore(wsDebugOpts),
          getBrowserAttached: isBrowserAttached,
          control: sendControlCommand,
          readSession: () => readSessionFile(sessionFilePath),
          getDevServerUrl: () => devServerUrl,
          getCompileState: () => ({ ...compileState, buildErrors: [...compileState.buildErrors] }),
          getManifestFallback: () => getManifestRecordForTarget(ctx.config.manifest, ctx.browser) ?? {},
          getRuntimeErrors,
          clearRuntimeErrors,
          triggerReload: async (kind) => {
            if (resolved.launch === "firefox" || resolved.launch === "zen") {
              await reloadFirefoxAddonViaRdp(ctx.distPath);
            } else {
              notifyReload(kind);
            }
          },
        },
        mcpPort
      );
      await persistSession({ mcpPort: activeMcpServer.port, mcpUrl: activeMcpServer.url });
      logDoneWithValue("MCP server:", activeMcpServer.url);
    } catch (err: unknown) {
      error("Failed to start MCP server:", err);
    }
  }
  try {
    devServerRef = await rsbuild.startDevServer({ getPortSilently: true });
  } catch (e) {
    compileLoading.stop();
    throw e;
  }
  activeDevServer = devServerRef as DevServerHandle;
  const urls = devServerRef?.urls ?? [];
  devServerUrl = urls[0] ?? `http://127.0.0.1:${devServerRef?.port ?? "?"}`;
  const displayUrl = formatDevServerDisplayUrl(devServerUrl);
  devServerInfo.url = displayUrl;
  if (cdpPort) {
    void fetchCdpWebSocketUrl(cdpPort).then((cdpUrl) => {
      if (cdpUrl) {
        void persistSession({ cdpUrl });
        if (isVerboseLogEnabled()) logDoneWithValue("CDP endpoint:", `http://127.0.0.1:${cdpPort}`);
      }
    });
  }
  await persistSession({ status: "ready" });
  // Step timing hidden by default; ADDFOX_VERBOSE=1 re-enables for troubleshooting
  if (isVerboseLogEnabled()) {
    logDoneTimed("Dev server " + displayUrl, Math.round(performance.now() - devServerStart));
  }

  registerDevSignalHandlers();
}

function shouldLaunchBrowserForBuild(options: ResolvedCliOptions): boolean {
  return options.open && options.browserSpecified;
}

/** Build mode: compile + optional zip + optional browser launch. */
async function runBuild(root: string, argv: string[]): Promise<void> {
  // Load config first to get defaults
  const { config, baseEntries, entries } = resolveAddfoxConfig(root);
  
  const resolved = resolveOptions(argv, config);
  const options: PipelineOptions = {
    root,
    command: 'build',
    ...resolved,
    config,
    baseEntries,
    entries,
  };
  const rsbuildReadyStart = performance.now();
  const ctx = await runPipeline(options);
  const rsbuild = await createRsbuildInstance(ctx);
  // Step timing hidden by default; ADDFOX_VERBOSE=1 re-enables for troubleshooting
  if (isVerboseLogEnabled()) {
    logDoneTimed("Rsbuild ready", Math.round(performance.now() - rsbuildReadyStart));
  }

  const buildStart = performance.now();
  const buildLoading = startLoading("Building extension...");
  let buildResult: Awaited<ReturnType<typeof rsbuild.build>>;
  try {
    buildResult = await rsbuild.build();
  } finally {
    buildLoading.stop();
  }
  logDoneTimed("Rsbuild build", Math.round(performance.now() - buildStart));
  setOutputPrefixAddfox();

  if (ctx.config.zip !== false) {
    const zipPath = await zipDist(ctx.distPath, ctx.root, ctx.config.outDir, ctx.browser);
    logDone("Zipped output to", zipPath);
  }

  const distDir = (rsbuild.context as { distPath?: string } | undefined)?.distPath || ctx.distPath;
  const distSize = getBuildOutputSize(buildResult) ?? getDistSizeSync(distDir);
  if (distSize >= 0) logDoneWithValue("Extension size:", formatBytes(distSize));

  // Build is non-interactive by default. Passing -b/--browser opts into
  // launching that browser with the freshly built extension loaded.
  if (shouldLaunchBrowserForBuild(resolved)) {
    registerDevSignalHandlers();
    const browserPathConfig = ctx.config.browserPath ?? {};
    await launchBrowserOnly({
      distPath: distDir,
      browser: resolved.launch,
      keepBrowserProfile: resolved.keepBrowserProfile,
      root: ctx.root,
      outputRoot: ctx.config.outputRoot,
      browserConfig: ctx.config.browser,
      chromePath: browserPathConfig.chrome,
      chromiumPath: browserPathConfig.chromium,
      edgePath: browserPathConfig.edge,
      bravePath: browserPathConfig.brave,
      vivaldiPath: browserPathConfig.vivaldi,
      operaPath: browserPathConfig.opera,
      santaPath: browserPathConfig.santa,
      arcPath: browserPathConfig.arc,
      yandexPath: browserPathConfig.yandex,
      browserosPath: browserPathConfig.browseros,
      egoPath: browserPathConfig.ego,
      customPath: browserPathConfig.custom,
      firefoxPath: browserPathConfig.firefox,
      zenPath: browserPathConfig.zen,
    });
  }
}

async function main(): Promise<void> {
  if (!process.env.BROWSERSLIST_IGNORE_OLD_DATA) {
    process.env.BROWSERSLIST_IGNORE_OLD_DATA = "1";
  }
  const argv = process.argv.slice(2);

  const command = argv[0];

  if (command === "create") {
    const { runCreateApp } = await import("create-addfox-app");
    await runCreateApp(argv.slice(1));
    return;
  }

  if (argv.includes("--help") || argv.includes("-h")) {
    printHelp();
    return;
  }

  if (argv.includes("--version") || argv.includes("-v")) {
    console.log(getVersion());
    return;
  }

  if (command === "logs" || command === "mcp") {
    const outputRoot = hasConfigFile()
      ? resolveAddfoxConfig(root).config.outputRoot
      : ".addfox";
    if (command === "logs") await runLogs(root, argv, outputRoot);
    else await runMcp(root, argv, outputRoot);
    return;
  }

  wrapAddfoxOutput();
  setAddfoxLoggerRawWrites(getRawWrites());
  const rsbuildVersion = getRsbuildVersion(root);
  log("Addfox " + getVersion() + " with " + PURPLE + "Rsbuild " + rsbuildVersion + RESET);
  const expectedRsbuild = getExpectedRsbuildVersion();
  if (expectedRsbuild && isVersionBelow(rsbuildVersion, expectedRsbuild)) {
    warn(
      `Resolved @rsbuild/core@${rsbuildVersion} is older than @addfox/cli's expected >=${expectedRsbuild}. ` +
      `Remove any pinned old @rsbuild/core from your project package.json or run your package manager's update command.`
    );
  }

  if (command === "test") {
    await runTest(root, argv);
    return;
  }

  if (!hasConfigFile()) {
    throw new AddfoxError({
      code: ADDFOX_ERROR_CODES.CONFIG_NOT_FOUND,
      message: "Addfox config file not found",
      details: `No addfox.config.ts, addfox.config.js or addfox.config.mjs found under ${root}`,
      hint: "Run the command from project root or create addfox.config.ts / addfox.config.js",
    });
  }

  // Command is determined by runDev/runBuild internally; set env before running
  process.env.NODE_ENV = command === "dev" ? "development" : "production";

  if (command === "dev") {
    await runDev(root, argv);
  } else {
    await runBuild(root, argv);
  }
}

main().catch((e) => {
  error(formatError(e));
  exitWithError(e);
});
