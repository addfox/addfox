import { describe, expect, it } from "@rstest/core";
import type { AddfoxResolvedConfig, EntryInfo } from "@addfox/core";
import { monitorPlugin } from "../src/index.ts";

function minimalConfig(manifest: AddfoxResolvedConfig["manifest"]): AddfoxResolvedConfig {
  return { manifest, appDir: "/app", outDir: "/out" } as AddfoxResolvedConfig;
}

function minimalEntry(name: string): EntryInfo {
  return { name, scriptPath: `/${name}.ts`, htmlPath: `/${name}.html`, html: true };
}

function decodeDataModule(value: string): string {
  return decodeURIComponent(value.slice("data:text/javascript,".length));
}

describe("plugin-extension-monitor", () => {
  it("monitorPlugin returns plugin with name rsbuild-plugin-extension-monitor", () => {
    const config = minimalConfig({ name: "X", version: "1.0.0", manifest_version: 3 });
    const plugin = monitorPlugin(config, [minimalEntry("popup")]);
    expect(plugin.name).toBe("rsbuild-plugin-extension-monitor");
    expect(plugin.setup).toBeDefined();
    expect(typeof plugin.setup).toBe("function");
  });

  it("monitorPlugin setup runs without error", () => {
    const config = minimalConfig({ name: "X", version: "1.0.0", manifest_version: 3 });
    const plugin = monitorPlugin(config, [minimalEntry("popup")]);
    const api = {
      modifyRsbuildConfig: (fn: (c: unknown) => void) => fn({ source: { entry: {} } }),
      onBeforeCreateCompiler: () => {},
    };
    expect(() => plugin.setup!(api as never)).not.toThrow();
  });

  it("modifyRsbuildConfig injects data:text/javascript snippet for each entry and preserves html: false", () => {
    const config = minimalConfig({ name: "X", version: "1.0.0", manifest_version: 3 });
    const plugin = monitorPlugin(config, [
      { name: "background", scriptPath: "/app/background.ts", html: false },
      { name: "content", scriptPath: "/app/content.ts", html: false },
    ]);
    const cfg: {
      source: {
        entry: Record<string, { import: string; html: boolean }>;
      };
    } = {
      source: {
        entry: {
          background: { import: "/app/background.ts", html: false },
          content: { import: "/app/content.ts", html: false },
        },
      },
    };
    const api = {
      modifyRsbuildConfig: (fn: (c: unknown) => void) => {
        fn(cfg);
        const src = (cfg as Record<string, unknown>).source as Record<string, unknown>;
        const entry = src.entry as Record<string, { import: string[]; html?: boolean }>;
        
        // Check background entry
        expect(entry.background.import.length).toBe(2);
        expect(entry.background.import[0]).toContain("data:text/javascript");
        const backgroundSnippet = decodeDataModule(entry.background.import[0]);
        expect(backgroundSnippet).toContain("setupAddfoxMonitor");
        expect(backgroundSnippet).toContain("startHmrReloadClient");
        expect(entry.background.import[1]).toBe("/app/background.ts");
        expect(entry.background.html).toBe(false);
        
        // Check content entry
        expect(entry.content.import.length).toBe(2);
        expect(entry.content.import[0]).toContain("data:text/javascript");
        const contentSnippet = decodeDataModule(entry.content.import[0]);
        expect(contentSnippet).toContain("setupAddfoxMonitor");
        expect(entry.content.import[1]).toBe("/app/content.ts");
        expect(entry.content.html).toBe(false);
      },
      onBeforeCreateCompiler: () => {},
    };
    plugin.setup!(api as never);
  });

  it("preserves default HTML generation for custom string entries and html: false for custom no-HTML entries", () => {
    const config = minimalConfig({ name: "X", version: "1.0.0", manifest_version: 3 });
    const plugin = monitorPlugin(config, [
      minimalEntry("popup"),
      minimalEntry("player"),
      minimalEntry("download"),
      { name: "sniffer", scriptPath: "/app/sniffer/index.ts", html: false },
    ]);
    const cfg: {
      source: {
        entry: Record<string, string | { import: string; html?: boolean }>;
      };
    } = {
      source: {
        entry: {
          popup: "/app/popup/index.ts",
          player: "/app/player/index.ts",
          download: "/app/download/index.ts",
          sniffer: { import: "/app/sniffer/index.ts", html: false },
        },
      },
    };
    const api = {
      modifyRsbuildConfig: (fn: (c: unknown) => void) => {
        fn(cfg);
        const src = (cfg as Record<string, unknown>).source as Record<string, unknown>;
        const entry = src.entry as Record<string, { import: string[]; html?: boolean }>;

        for (const name of ["popup", "player", "download"]) {
          expect(entry[name].import.length).toBe(2);
          expect(decodeDataModule(entry[name].import[0])).toContain(`setupAddfoxMonitor({ entry: ${JSON.stringify(name)} })`);
          expect(entry[name].import[1]).toBe(`/app/${name}/index.ts`);
          expect(entry[name].html).toBeUndefined();
        }

        expect(entry.sniffer.import.length).toBe(2);
        expect(decodeDataModule(entry.sniffer.import[0])).toContain('setupAddfoxMonitor({ entry: "sniffer" })');
        expect(entry.sniffer.import[1]).toBe("/app/sniffer/index.ts");
        expect(entry.sniffer.html).toBe(false);
      },
      onBeforeCreateCompiler: () => {},
    };
    plugin.setup!(api as never);
  });

  it("handles string[] entry values without disabling HTML generation", () => {
    const config = minimalConfig({ name: "X", version: "1.0.0", manifest_version: 3 });
    const plugin = monitorPlugin(config, [minimalEntry("player")]);
    const cfg: {
      source: {
        entry: Record<string, string[]>;
      };
    } = {
      source: {
        entry: {
          player: ["/app/polyfill.ts", "/app/player/index.ts"],
        },
      },
    };
    const api = {
      modifyRsbuildConfig: (fn: (c: unknown) => void) => {
        fn(cfg);
        const src = (cfg as Record<string, unknown>).source as Record<string, unknown>;
        const entry = src.entry as Record<string, { import: string[]; html?: boolean }>;

        expect(entry.player.import.length).toBe(3);
        expect(decodeDataModule(entry.player.import[0])).toContain('setupAddfoxMonitor({ entry: "player" })');
        expect(entry.player.import[1]).toBe("/app/polyfill.ts");
        expect(entry.player.import[2]).toBe("/app/player/index.ts");
        expect(entry.player.html).toBeUndefined();
      },
      onBeforeCreateCompiler: () => {},
    };
    plugin.setup!(api as never);
  });

  it("preserves custom HTML string entries in entry: false mode (empty entries list)", () => {
    const config = minimalConfig({ name: "X", version: "1.0.0", manifest_version: 3 });
    const plugin = monitorPlugin(config, []);
    const cfg: {
      source: {
        entry: Record<string, string | { import: string; html?: boolean }>;
      };
    } = {
      source: {
        entry: {
          player: "./app/player/index.tsx",
          background: { import: "./app/background/index.ts", html: false },
        },
      },
    };
    const api = {
      modifyRsbuildConfig: (fn: (c: unknown) => void) => {
        fn(cfg);
        const src = (cfg as Record<string, unknown>).source as Record<string, unknown>;
        const entry = src.entry as Record<string, { import: string[]; html?: boolean }>;

        expect(entry.player.import.length).toBe(2);
        expect(entry.player.import[1]).toBe("./app/player/index.tsx");
        expect(entry.player.html).toBeUndefined();

        expect(entry.background.import.length).toBe(2);
        expect(entry.background.import[1]).toBe("./app/background/index.ts");
        expect(entry.background.html).toBe(false);
      },
      onBeforeCreateCompiler: () => {},
    };
    plugin.setup!(api as never);
  });

  it("Firefox registers the control channel without handling reload broadcasts", () => {
    const config = minimalConfig({ name: "X", version: "1.0.0", manifest_version: 3 });
    const plugin = monitorPlugin(config, [minimalEntry("background")], "firefox");
    const cfg = { source: { entry: { background: { import: ["/app/background.ts"] } } } };
    plugin.setup!({
      modifyRsbuildConfig(fn: (c: unknown) => void) { fn(cfg); },
    } as never);
    expect(decodeDataModule(cfg.source.entry.background.import[0])).toContain("startHmrReloadClient({ controlOnly: true })");
  });

  it("modifyRsbuildConfig prepends to existing import array", () => {
    const config = minimalConfig({ name: "X", version: "1.0.0", manifest_version: 3 });
    const plugin = monitorPlugin(config, [minimalEntry("popup")]);
    const cfg: {
      source: {
        entry: Record<string, { import: string[] }>;
      };
    } = {
      source: {
        entry: {
          popup: { import: ["/app/popup.ts"] },
        },
      },
    };
    const api = {
      modifyRsbuildConfig: (fn: (c: unknown) => void) => {
        fn(cfg);
        const src = (cfg as Record<string, unknown>).source as Record<string, unknown>;
        const entry = src.entry as Record<string, { import: string[] }>;
        
        expect(entry.popup.import.length).toBe(2);
        expect(entry.popup.import[0]).toContain("data:text/javascript");
        expect(entry.popup.import[1]).toBe("/app/popup.ts");
      },
      onBeforeCreateCompiler: () => {},
    };
    plugin.setup!(api as never);
  });

  it("modifyRsbuildConfig skips entries not in namesToInject", () => {
    const config = minimalConfig({ name: "X", version: "1.0.0", manifest_version: 3 });
    const plugin = monitorPlugin(config, [minimalEntry("background")]);
    const cfg: {
      source: {
        entry: Record<string, unknown>;
      };
    } = {
      source: {
        entry: {
          background: "/app/background.ts",
          popup: { import: "/app/popup.ts" },
        },
      },
    };
    const api = {
      modifyRsbuildConfig: (fn: (c: unknown) => void) => {
        fn(cfg);
        const src = (cfg as Record<string, unknown>).source as Record<string, unknown>;
        const entry = src.entry as Record<string, unknown>;
        // background is injected
        const bg = entry.background as { import: string[] };
        expect(decodeDataModule(bg.import[0])).toContain("setupAddfoxMonitor");
        // popup is not in namesToInject — should be left as-is
        expect(entry.popup).toEqual({ import: "/app/popup.ts" });
      },
      onBeforeCreateCompiler: () => {},
    };
    plugin.setup!(api as never);
  });

  it("modifyRsbuildConfig handles string import property", () => {
    const config = minimalConfig({ name: "X", version: "1.0.0", manifest_version: 3 });
    const plugin = monitorPlugin(config, [minimalEntry("popup")]);
    const cfg: {
      source: {
        entry: Record<string, unknown>;
      };
    } = {
      source: {
        entry: {
          popup: { import: "/app/popup.ts" },
        },
      },
    };
    const api = {
      modifyRsbuildConfig: (fn: (c: unknown) => void) => {
        fn(cfg);
        const src = (cfg as Record<string, unknown>).source as Record<string, unknown>;
        const entry = src.entry as Record<string, { import: string[] }>;
        // popup has string import — should be wrapped with snippet
        const snippet = decodeDataModule(entry.popup.import[0]);
        expect(snippet).toContain("setupAddfoxMonitor");
        expect(entry.popup.import[1]).toBe("/app/popup.ts");
      },
      onBeforeCreateCompiler: () => {},
    };
    plugin.setup!(api as never);
  });

  it("hotReload false does not inject startHmrReloadClient for any browser", () => {
    const config = minimalConfig({ name: "X", version: "1.0.0", manifest_version: 3 });
    (config as Record<string, unknown>).hotReload = false;
    const plugin = monitorPlugin(config, [minimalEntry("background")], "firefox");
    const cfg: {
      source: {
        entry: Record<string, string>;
      };
    } = {
      source: {
        entry: {
          background: "/app/background.ts",
        },
      },
    };
    const api = {
      modifyRsbuildConfig: (fn: (c: unknown) => void) => {
        fn(cfg);
        const src = (cfg as Record<string, unknown>).source as Record<string, unknown>;
        const entry = src.entry as Record<string, { import: string[]; html: boolean }>;
        const snippet = decodeDataModule(entry.background.import[0]);
        expect(snippet).toContain("setupAddfoxMonitor");
        expect(snippet).not.toContain("startHmrReloadClient");
      },
      onBeforeCreateCompiler: () => {},
    };
    plugin.setup!(api as never);
  });

  it("injects wsPort and sessionToken globals into the entry snippet", () => {
    const config = minimalConfig({ name: "X", version: "1.0.0", manifest_version: 3 });
    const plugin = monitorPlugin(config, [minimalEntry("background")], "chromium", {
      wsPort: 23456,
      sessionToken: "tok-123",
    });
    const cfg = { source: { entry: { background: "/app/background.ts" } } };
    const api = {
      modifyRsbuildConfig: (fn: (c: unknown) => void) => {
        fn(cfg);
        const entry = cfg.source.entry as unknown as Record<string, { import: string[] }>;
        const snippet = decodeDataModule(entry.background.import[0]);
        expect(snippet).toContain("globalThis.__ADDFOX_WS_PORT__ = 23456;");
        expect(snippet).toContain('globalThis.__ADDFOX_SESSION_TOKEN__ = "tok-123";');
        expect(snippet).not.toContain("AGENT_MODE");
      },
    };
    plugin.setup!(api as never);
  });

  it("should have enforce: 'post' to ensure it runs after entryPlugin", () => {
    const config = minimalConfig({ name: "X", version: "1.0.0", manifest_version: 3 });
    const plugin = monitorPlugin(config, [minimalEntry("background")]);
    
    // Verify enforce is set to "post" to ensure correct plugin execution order
    expect(plugin.enforce).toBe("post");
  });

  it("should handle entry when entryPlugin sets it first (simulating execution order)", () => {
    const config = minimalConfig({ name: "X", version: "1.0.0", manifest_version: 3 });
    const plugin = monitorPlugin(config, [
      { name: "background", scriptPath: "/app/background.ts", html: false },
      minimalEntry("popup"),
      minimalEntry("player"),
    ]);
    
    // Simulate entryPlugin adding entries first (object with html: false for no-HTML, string for HTML)
    const configAfterEntryPlugin = {
      source: {
        entry: {
          background: { import: "/app/background.ts", html: false },
          popup: "/app/popup.ts",
          player: "/app/player.ts",
        },
      },
    };
    
    const api = {
      modifyRsbuildConfig: (fn: (c: unknown) => void) => {
        // Run with config after entryPlugin has modified it
        fn(configAfterEntryPlugin);
        
        // Verify monitorPlugin successfully injected snippets without disabling HTML on custom entries
        const src = (configAfterEntryPlugin as Record<string, unknown>).source as Record<string, unknown>;
        const entry = src.entry as Record<string, { import: string[]; html?: boolean }>;
        
        // Should have injected data:text/javascript snippet for all entries
        expect(entry.background.import).toBeDefined();
        expect(Array.isArray(entry.background.import)).toBe(true);
        expect(entry.background.import[0]).toContain("data:text/javascript");
        expect(decodeDataModule(entry.background.import[0])).toContain("setupAddfoxMonitor");
        expect(entry.background.html).toBe(false);
        
        expect(entry.popup.import).toBeDefined();
        expect(Array.isArray(entry.popup.import)).toBe(true);
        expect(entry.popup.import[0]).toContain("data:text/javascript");
        expect(decodeDataModule(entry.popup.import[0])).toContain("setupAddfoxMonitor");
        expect(entry.popup.html).not.toBe(false);

        expect(entry.player.import).toBeDefined();
        expect(Array.isArray(entry.player.import)).toBe(true);
        expect(entry.player.import[0]).toContain("data:text/javascript");
        expect(decodeDataModule(entry.player.import[0])).toContain("setupAddfoxMonitor");
        expect(entry.player.html).not.toBe(false);
      },
      onBeforeCreateCompiler: () => {},
    };
    
    plugin.setup!(api as never);
  });
});
