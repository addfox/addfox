/**
 * Central list of framework Rsbuild plugins. Add or remove plugins here only.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import type { RsbuildConfig } from "@rsbuild/core";
import type { PipelineContext } from "@addfox/core";
import { getManifestRecordForTarget, resolveDevConnectPorts } from "@addfox/core";
import { entryPlugin } from "@addfox/rsbuild-plugin-extension-entry";
import { extensionPlugin } from "@addfox/rsbuild-plugin-extension-manifest";
import { monitorPlugin } from "@addfox/rsbuild-plugin-extension-monitor";
import { getVueRsbuildPlugins } from "@addfox/rsbuild-plugin-vue";

type LoosePlugin = RsbuildConfig["plugins"] extends (infer P)[] ? P : never;

function expandUserPlugins(
  userPlugins: RsbuildConfig["plugins"] | undefined,
  appRoot: string
): LoosePlugin[] {
  const out: LoosePlugin[] = [];
  const list = userPlugins ?? [];
  const arr = Array.isArray(list) ? list : [list];
  for (const p of arr) {
    const name = (p as { name?: string } | null)?.name;
    if (name === "rsbuild-plugin-vue") {
      const vuePlugins = getVueRsbuildPlugins(appRoot);
      if (Array.isArray(vuePlugins)) out.push(...(vuePlugins as LoosePlugin[]));
    }
    out.push(p as LoosePlugin);
  }
  return out;
}

/**
 * Build the framework plugin array for base Rsbuild config.
 * Modifying the pipeline plugin set = edit this function only.
 */
export function buildFrameworkPluginList(
  ctx: PipelineContext,
  devBridgeOpts?: { wsPort?: number; sessionToken?: string }
): LoosePlugin[] {
  const useEntry = (ctx.config as { entry?: Record<string, unknown> | false }).entry !== false;
  const expanded = expandUserPlugins(ctx.config.plugins, ctx.root);
  const useMonitor = ctx.isDev;

  let entries = ctx.entries;
  // Content-only extensions need an extension-origin relay in dev. Keep it out of
  // production builds and leave custom entry/manifest backgrounds untouched.
  if (useMonitor && useEntry && entries.some(e => e.name === "content") &&
      !entries.some(e => e.name === "background") &&
      !getManifestRecordForTarget(ctx.config.manifest, ctx.browser)?.background) {
    const dir = resolve(ctx.root, ctx.config.outputRoot, "cache", "monitor");
    mkdirSync(dir, { recursive: true });
    const scriptPath = resolve(dir, "background.js");
    writeFileSync(scriptPath, "export {};\n");
    entries = [...entries, { name: "background", scriptPath, html: false }];
  }

  const list: LoosePlugin[] = [];
  if (useEntry) {
    list.push(entryPlugin(ctx.config, entries, ctx.distPath, { browser: ctx.browser, isDev: ctx.isDev }) as LoosePlugin);
  }
  list.push(...expanded);

  if (useMonitor) {
    list.push(monitorPlugin(ctx.config, entries, ctx.browser, devBridgeOpts) as LoosePlugin);
  }
  const devConnectPorts = ctx.isDev
    ? resolveDevConnectPorts(
        devBridgeOpts?.wsPort ? { wsPort: devBridgeOpts.wsPort } : ctx.config.hotReload,
        ctx.config.rsbuild,
        ctx.devServerPort
      )
    : undefined;
  list.push(extensionPlugin(ctx.config, entries, ctx.browser, ctx.distPath, devConnectPorts) as LoosePlugin);
  return list;
}
