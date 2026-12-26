import type { RsbuildPlugin, RsbuildPluginAPI } from "@rsbuild/core";
import type { AddfoxResolvedConfig, EntryInfo, BrowserTarget } from "@addfox/core";

const INJECT_MARKER = "/* addfox-monitor */";

/** Options for a single entry's monitor injection (no runtime detection; derived from entry name). */
function getMonitorEntryOpts(entryName: string): { registerShortcut: boolean } {
  return { registerShortcut: entryName === "background" };
}

/** Build the inline injection code for an entry */
function buildInjectionSnippet(
  entryName: string,
  opts: { registerShortcut: boolean; injectAddfoxWsReload: boolean; controlOnly: boolean; wsPort?: number; sessionToken?: string }
): string {
  const entryValue = JSON.stringify(entryName);
  const portLine =
    typeof opts.wsPort === "number"
      ? `globalThis.__ADDFOX_WS_PORT__ = ${JSON.stringify(opts.wsPort)};\n`
      : "";
  const tokenLine = opts.sessionToken
    ? `globalThis.__ADDFOX_SESSION_TOKEN__ = ${JSON.stringify(opts.sessionToken)};\n`
    : "";
  const setupCall = `setupAddfoxMonitor({ entry: ${entryValue} });`;
  if (entryName === "background") {
    if (opts.injectAddfoxWsReload) {
      return `${INJECT_MARKER}
import { setupAddfoxMonitor, startHmrReloadClient } from "addfox/monitor";
${portLine}${tokenLine}${setupCall}
startHmrReloadClient(${opts.controlOnly ? "{ controlOnly: true }" : ""});
`;
    }
    return `${INJECT_MARKER}
import { setupAddfoxMonitor } from "addfox/monitor";
${portLine}${tokenLine}${setupCall}
`;
  }
  return `${INJECT_MARKER}
import { setupAddfoxMonitor } from "addfox/monitor";
${portLine}${tokenLine}${setupCall}
`;
}

type RsbuildEntryValue =
  | string
  | string[]
  | {
      import: string | string[];
      html?: boolean;
      [key: string]: unknown;
    };

/**
 * Encapsulates the addfox dev monitor: entry injection only (inline code, no virtual modules).
 * No UI: errors are forwarded from background to dev server and logged to terminal.
 */
export interface MonitorPluginOptions {
  wsPort?: number;
  sessionToken?: string;
}

export class AddfoxMonitorPlugin {
  private readonly entryNames: string[];

  constructor(
    private readonly _resolvedConfig: AddfoxResolvedConfig,
    entries: EntryInfo[],
    private readonly _browser: BrowserTarget = "chromium",
    private readonly _monitorOpts: MonitorPluginOptions = {}
  ) {
    this.entryNames = entries.map((e) => e.name);
  }

  toRsbuildPlugin(): RsbuildPlugin {
    const self = this;
    
    return {
      name: "rsbuild-plugin-extension-monitor",
      enforce: "post" as const,
      setup(api: RsbuildPluginAPI) {
        // Use transformLoader to inject monitor code into each entry
        api.modifyRsbuildConfig((config) => {
          const source = config.source ?? {};
          const entry = source.entry as Record<string, RsbuildEntryValue> | undefined;

          if (!entry) return;
          
          const namesToInject =
            self.entryNames.length > 0 ? self.entryNames : Object.keys(entry);
          
          const injectAddfoxWsReload = self._resolvedConfig.hotReload !== false;

          // Prepend monitor code while preserving the original entry imports.
          // The HMR plugin relies on Rsbuild/Rspack keeping those files attached
          // to their entrypoints so modifiedFiles can trigger reload manager/RDP.
          const nextEntry: Record<string, RsbuildEntryValue> = {};
          for (const [key, value] of Object.entries(entry)) {
            if (!namesToInject.includes(key)) {
              nextEntry[key] = value;
              continue;
            }

            const opts = getMonitorEntryOpts(key);
            const snippet = buildInjectionSnippet(key, {
              ...opts,
              injectAddfoxWsReload,
              controlOnly: self._browser === "firefox",
              wsPort: self._monitorOpts.wsPort,
              sessionToken: self._monitorOpts.sessionToken,
            });
            const monitorImport = `data:text/javascript,${encodeURIComponent(snippet)}`;

            // Preserve Rsbuild's entry `html` semantics: plain string / string[] entries
            // default to generating HTML, while non-HTML entries (background, content,
            // custom `html: false`) already arrive as objects with `html: false`.
            if (typeof value === "string") {
              nextEntry[key] = {
                import: [monitorImport, value],
              };
              continue;
            }
            if (Array.isArray(value)) {
              nextEntry[key] = {
                import: [monitorImport, ...value],
              };
              continue;
            }
            if (value && typeof value === "object" && Array.isArray(value.import)) {
              nextEntry[key] = {
                ...value,
                import: [monitorImport, ...value.import],
              };
              continue;
            }
            if (value && typeof value === "object" && typeof value.import === "string") {
              nextEntry[key] = {
                ...value,
                import: [monitorImport, value.import],
              };
              continue;
            }
            
            nextEntry[key] = value;
          }
          
          config.source = { ...source, entry: nextEntry };
        });
      },
    };
  }
}

export function monitorPlugin(
  resolvedConfig: AddfoxResolvedConfig,
  entries: EntryInfo[],
  browser: BrowserTarget = "chromium",
  options?: MonitorPluginOptions
): RsbuildPlugin {
  const plugin = new AddfoxMonitorPlugin(resolvedConfig, entries, browser, options);
  return plugin.toRsbuildPlugin();
}
