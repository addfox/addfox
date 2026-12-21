import type { LaunchTarget, ReloadManagerEntry, BrowserConfig } from "@addfox/core";
import type { LaunchPathOptions } from "./browser/paths";
import type { ChromiumRunnerOverride } from "./browser/launcher";

export interface HmrPluginOptions {
  distPath: string;
  autoOpen?: boolean;
  browser?: LaunchTarget;
  chromePath?: string;
  chromiumPath?: string;
  edgePath?: string;
  bravePath?: string;
  vivaldiPath?: string;
  operaPath?: string;
  santaPath?: string;
  arcPath?: string;
  yandexPath?: string;
  browserosPath?: string;
  egoPath?: string;
  customPath?: string;
  firefoxPath?: string;
  zenPath?: string;
  /**
   * @deprecated Use `keepBrowserProfile` instead. Still honored during the
   * deprecation window.
   */
  cache?: boolean;
  /** Keep the browser profile (user data dir) between runs. Default false. */
  keepBrowserProfile?: boolean;
  /** Per-browser launch config (path / profile / keepBrowserProfile overrides). */
  browserConfig?: BrowserConfig;
  wsPort?: number;
  /** Optional loopback CDP port exposed for external browser automation tools. */
  remoteDebuggingPort?: number;
  /** Run Chromium or Firefox headless in dev. */
  headless?: boolean;
  /** Optional local session token used to authenticate browser/dev-server control frames. */
  sessionToken?: string;
  enableReload?: boolean;
  autoRefreshContentPage?: boolean;
  /**
   * Content/background entries with name and absolute path.
   * Enables precise entry tag injection and reloadManager-only scope; only these entries trigger WS notify.
   */
  reloadManagerEntries?: ReloadManagerEntry[];
  /** When true, enable debug: error output with bundler/framework, and .addfox/error.md write/delete. */
  debug?: boolean;
  /** Project root (for framework detection and error.md path). */
  root?: string;
  /** Output root under project (e.g. ".addfox") for error.md path. */
  outputRoot?: string;
  /** Mutable bag filled by the CLI with the dev server URL; printed in the shortcuts block. */
  devServerInfo?: { url?: string };
}

export interface HmrPluginTestDeps {
  runChromiumRunner?: ChromiumRunnerOverride;
  ensureDistReady?: (distPath: string) => Promise<boolean>;
  getBrowserPath?: (b: LaunchTarget, o: LaunchPathOptions) => string | null;
}
