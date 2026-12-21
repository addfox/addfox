import {
  CLI_COMMANDS,
  type AddfoxExperiments,
  type BrowserTarget,
  type CliCommand,
  type LaunchTarget,
} from "@addfox/core";
import { AddfoxError, ADDFOX_ERROR_CODES } from "@addfox/common";

const BROWSER_FLAGS = ["-b", "--browser"];
const REPORT_FLAGS = ["-r", "--report"];
const PORT_FLAG = "--port";
const MCP_FLAG = "--mcp";
const MCP_PORT_FLAG = "--mcp-port";
const CDP_FLAG = "--cdp";
const NO_CDP_FLAG = "--no-cdp";
const CDP_PORT_FLAG = "--cdp-port";

/** Maps any browser input to its manifest target (chromium/firefox) */
const BROWSER_TO_TARGET: Record<string, BrowserTarget> = {
  chromium: "chromium",
  chrome: "chromium",
  edge: "chromium",
  brave: "chromium",
  vivaldi: "chromium",
  opera: "chromium",
  santa: "chromium",
  arc: "chromium",
  yandex: "chromium",
  browseros: "chromium",
  ego: "chromium",
  custom: "chromium",
  firefox: "firefox",
  zen: "firefox",
};

/** Valid launch targets (browser names that can be launched) */
const VALID_LAUNCH_TARGETS = new Set([
  "chrome", "chromium", "edge", "brave", "vivaldi", "opera",
  "santa", "arc", "yandex", "browseros", "ego", "custom", "firefox", "zen",
]);

export interface CliParseResult {
  command: CliCommand;
  /** Browser target for manifest (chromium/firefox) */
  browser?: BrowserTarget;
  /** Specific browser to launch (chrome/chromium/edge/brave/firefox/...) */
  launch?: LaunchTarget;
  /** True when -b/--browser was explicitly provided. */
  browserSpecified?: boolean;
  unknownBrowser?: string;
  /**
   * @deprecated Use keepBrowserProfile instead. From -c/--cache or --no-cache.
   * Still honored during the deprecation window.
   */
  cache?: boolean;
  /** Keep browser profile between runs. From --keep-browser-profile / --no-keep-browser-profile. */
  keepBrowserProfile?: boolean;
  /** When true, same as debug: true in addfox.config (e.g. enable monitor in dev). From --debug. */
  debug?: boolean;
  /** When true, enable Rsdoctor build report (RSDOCTOR=true). From -r/--report. */
  report?: boolean;
  /** When false, do not auto-open browser. From --no-open. */
  open?: boolean;
  /** Rsbuild dev server port. From --port. */
  port?: number;
  /** Enable local MCP server in dev mode. From --mcp / --mcp-port. */
  mcp?: boolean;
  /** Optional port for the local MCP server. From --mcp=<port> or --mcp-port <port>. */
  mcpPort?: number;
  /** Expose loopback CDP port for external browser automation (auto-enabled with --mcp unless --no-cdp). */
  cdp?: boolean;
  /** Optional CDP port. From --cdp-port <port> or --cdp=<port>. */
  cdpPort?: number;
  /** Launch Chromium or Firefox headless in dev. From --headless. */
  headless?: boolean;
}

/** CLI parser: parses command, -b/--browser; throws AddfoxError on invalid input. */
export class CliParser {
  parse(argv: string[]): CliParseResult {
    const cmdRaw = argv[0] ?? "dev";
    const command = CLI_COMMANDS.includes(cmdRaw as CliCommand) ? (cmdRaw as CliCommand) : null;
    if (command === null) {
      throw new AddfoxError({
        code: ADDFOX_ERROR_CODES.UNKNOWN_COMMAND,
        message: "Unknown command",
        details: `Command: "${cmdRaw}"`,
        hint: "Supported: addfox dev | addfox build | addfox test [-b chrome|...]; custom requires browser.custom in config",
      });
    }
    const { browser, launch, unknown: unknownBrowser, specified: browserSpecified } = this.getBrowserFromArgv(argv);
    const cache = this.getCacheFromArgv(argv);
    const keepBrowserProfile = this.getKeepBrowserProfileFromArgv(argv);
    const debug = this.getDebugFromArgv(argv);
    const report = this.getReportFromArgv(argv);
    const open = this.getOpenFromArgv(argv);
    const port = this.getPortFromArgv(argv);
    const { mcp, mcpPort } = this.getMcpFromArgv(argv);
    const { cdp, cdpPort } = this.getCdpFromArgv(argv);
    const headless = argv.includes("--headless") || argv.includes("--no-headless")
      ? argv.lastIndexOf("--headless") > argv.lastIndexOf("--no-headless")
      : undefined;
    return { command, browser, launch, browserSpecified, unknownBrowser, cache, keepBrowserProfile, debug, report, open, port, mcp, mcpPort, cdp, cdpPort, headless };
  }

  private getCdpFromArgv(argv: string[]): { cdp?: boolean; cdpPort?: number } {
    let cdp: boolean | undefined;
    let cdpPort: number | undefined;
    for (let i = 0; i < argv.length; i++) {
      const arg = argv[i];
      if (arg === CDP_FLAG) cdp = true;
      else if (arg === NO_CDP_FLAG) cdp = false;
      else if (arg.startsWith(`${CDP_FLAG}=`)) {
        cdp = true;
        cdpPort = this.parsePort(arg.slice(CDP_FLAG.length + 1), CDP_FLAG);
      } else if (arg === CDP_PORT_FLAG) {
        cdp = true;
        const value = argv[i + 1];
        cdpPort = this.parsePort(value && !value.startsWith("-") ? value : "", CDP_PORT_FLAG);
      } else if (arg.startsWith(`${CDP_PORT_FLAG}=`)) {
        cdp = true;
        cdpPort = this.parsePort(arg.slice(CDP_PORT_FLAG.length + 1), CDP_PORT_FLAG);
      }
    }
    return { cdp, cdpPort };
  }

  private getBrowserFromArgv(argv: string[]): { browser?: BrowserTarget; launch?: LaunchTarget; unknown?: string; specified: boolean } {
    for (let i = 0; i < argv.length; i++) {
      const arg = argv[i];
      if (BROWSER_FLAGS.includes(arg)) {
        const value = argv[i + 1];
        if (value && !value.startsWith("-")) {
          const normalized = value.trim().toLowerCase();
          const browser = BROWSER_TO_TARGET[normalized];
          if (browser) {
            // launch is the specific browser (chrome/edge/brave...), browser is the target (chromium/firefox)
            const launch = (VALID_LAUNCH_TARGETS.has(normalized) ? normalized : undefined) as LaunchTarget | undefined;
            return { browser, launch, specified: true };
          }
          return { unknown: value, specified: true };
        }
      }
      if (arg.startsWith("-b=") || arg.startsWith("--browser=")) {
        const normalized = (arg.split("=")[1] ?? "").trim().toLowerCase();
        const browser = BROWSER_TO_TARGET[normalized];
        if (browser) {
          const launch = (VALID_LAUNCH_TARGETS.has(normalized) ? normalized : undefined) as LaunchTarget | undefined;
          return { browser, launch, specified: true };
        }
        return { unknown: normalized, specified: true };
      }
    }
    return { specified: false };
  }

  private getCacheFromArgv(argv: string[]): boolean | undefined {
    let cache: boolean | undefined;
    for (const arg of argv) {
      if (arg === "-c" || arg === "--cache") cache = true;
      if (arg === "--no-cache") cache = false;
    }
    return cache;
  }

  private getKeepBrowserProfileFromArgv(argv: string[]): boolean | undefined {
    let keepBrowserProfile: boolean | undefined;
    for (const arg of argv) {
      if (arg === "--keep-browser-profile") keepBrowserProfile = true;
      if (arg === "--no-keep-browser-profile") keepBrowserProfile = false;
    }
    return keepBrowserProfile;
  }

  private getDebugFromArgv(argv: string[]): true | undefined {
    return argv.some((arg) => arg === "--debug") ? true : undefined;
  }

  private getReportFromArgv(argv: string[]): true | undefined {
    return argv.some((arg) => REPORT_FLAGS.includes(arg)) ? true : undefined;
  }

  private getOpenFromArgv(argv: string[]): boolean {
    return !argv.some((arg) => arg === "--no-open");
  }

  private getPortFromArgv(argv: string[]): number | undefined {
    for (let i = 0; i < argv.length; i++) {
      const value = this.readPortValue(argv, i);
      if (value !== undefined) return this.parsePort(value);
    }
    return undefined;
  }

  private readPortValue(argv: string[], index: number): string | undefined {
    const arg = argv[index];
    if (arg === PORT_FLAG) {
      const value = argv[index + 1];
      return value && !value.startsWith("-") ? value : "";
    }
    return arg.startsWith(`${PORT_FLAG}=`) ? arg.slice(PORT_FLAG.length + 1) : undefined;
  }

  private parsePort(value: string, flagName: string = PORT_FLAG): number {
    const port = Number(value);
    if (Number.isInteger(port) && port > 0 && port <= 65535) return port;
    throw new AddfoxError({
      code: ADDFOX_ERROR_CODES.INVALID_ARGUMENT,
      message: `Invalid ${flagName} value`,
      details: `Current value: "${value}"`,
      hint: `Use ${flagName} <1-65535>, for example: addfox dev ${flagName} ${flagName === PORT_FLAG ? "3001" : "23334"}`,
    });
  }

  private getMcpFromArgv(argv: string[]): { mcp?: boolean; mcpPort?: number } {
    let mcp: boolean | undefined;
    let mcpPort: number | undefined;
    for (let i = 0; i < argv.length; i++) {
      const arg = argv[i];
      if (arg === MCP_FLAG) {
        mcp = true;
      } else if (arg === "--no-mcp") {
        mcp = false;
      } else if (arg.startsWith(`${MCP_FLAG}=`)) {
        mcp = true;
        mcpPort = this.parsePort(arg.slice(MCP_FLAG.length + 1), MCP_FLAG);
      } else if (arg === MCP_PORT_FLAG) {
        mcp = true;
        const value = argv[i + 1];
        mcpPort = this.parsePort(value && !value.startsWith("-") ? value : "", MCP_PORT_FLAG);
      } else if (arg.startsWith(`${MCP_PORT_FLAG}=`)) {
        mcp = true;
        mcpPort = this.parsePort(arg.slice(MCP_PORT_FLAG.length + 1), MCP_PORT_FLAG);
      }
    }
    return { mcp, mcpPort };
  }

  assertSupportedBrowser(value: string): asserts value is BrowserTarget {
    const b = BROWSER_TO_TARGET[value.trim().toLowerCase()];
    if (b) return;
    throw new AddfoxError({
      code: ADDFOX_ERROR_CODES.INVALID_BROWSER,
      message: "Unsupported browser argument",
      details: `Current value: "${value}"`,
      hint:
        "Use -b chrome/chromium/edge/brave/vivaldi/opera/santa/arc/yandex/browseros/ego/custom/firefox/zen or --browser=...; use custom only with browser.custom in config",
    });
  }
}

const defaultParser: CliParser = new CliParser();

/** Sources for keepBrowserProfile resolution, in priority order. */
export interface KeepBrowserProfileSources {
  /** CLI --keep-browser-profile / --no-keep-browser-profile (highest priority). */
  cli?: boolean;
  /** browser.<name>.keepBrowserProfile for the launched browser. */
  perBrowser?: boolean;
  /** Top-level keepBrowserProfile in addfox.config. */
  config?: boolean;
  /** @deprecated CLI -c/--cache or --no-cache. */
  cliCache?: boolean;
  /** @deprecated `cache` in addfox.config. */
  configCache?: boolean;
}

/**
 * Resolve browser profile retention.
 * Precedence: CLI --keep-browser-profile > browser.<name>.keepBrowserProfile
 *   > top-level keepBrowserProfile > deprecated cache (CLI, then config) > false.
 */
export function resolveKeepBrowserProfile(s: KeepBrowserProfileSources): boolean {
  return s.cli ?? s.perBrowser ?? s.config ?? s.cliCache ?? s.configCache ?? false;
}

/** CLI flags override project defaults. Only opt in via a boolean or a valid port. */
export function resolveDevExperiments(parsed: CliParseResult, config: AddfoxExperiments = {}) {
  if (parsed.command !== "dev") return { mcp: false, cdp: false, headless: false };
  function invalid(key: string, expected: string): never {
    throw new AddfoxError({
      code: ADDFOX_ERROR_CODES.INVALID_ARGUMENT,
      message: `Invalid experiments${key ? "." + key : ""} in addfox.config`,
      details: `Expected ${expected}`,
      hint: "See https://addfox.dev/config/experiments",
    });
  }
  if (!config || typeof config !== "object" || Array.isArray(config)) invalid("", "an object");
  if (config.headless !== undefined && typeof config.headless !== "boolean") invalid("headless", "a boolean");
  function endpoint(key: "mcp" | "cdp") {
    const value = config[key];
    if (value === undefined || typeof value === "boolean") return { enabled: value };
    if (!value || typeof value !== "object" || !Number.isInteger(value.port) || value.port < 1 || value.port > 65535) {
      invalid(key, "a boolean or { port: 1–65535 }");
    }
    return { enabled: true, port: value.port };
  }
  const server = endpoint("mcp");
  const browser = endpoint("cdp");
  const mcp = parsed.mcp ?? server.enabled ?? false;
  const cdp = parsed.cdp ?? browser.enabled ?? mcp;
  return {
    mcp,
    mcpPort: mcp ? parsed.mcpPort ?? server.port : undefined,
    cdp,
    cdpPort: cdp ? parsed.cdpPort ?? browser.port : undefined,
    headless: parsed.headless ?? config.headless ?? false,
  };
}

export function parseCliArgs(argv: string[]): CliParseResult {
  return defaultParser.parse(argv);
}

export function assertSupportedBrowser(value: string): asserts value is BrowserTarget {
  defaultParser.assertSupportedBrowser(value);
}
