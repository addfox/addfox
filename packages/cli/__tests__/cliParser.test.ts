import { describe, expect, it } from "@rstest/core";
import {
  CliParser,
  parseCliArgs,
  assertSupportedBrowser,
  resolveKeepBrowserProfile,
  resolveDevExperiments,
} from "../src/cli/args.ts";
import { AddfoxError, ADDFOX_ERROR_CODES } from "@addfox/common";

describe("experiments", () => {
  const dev = (...args: string[]) => parseCliArgs(["dev", ...args]);

  it("keeps development features opt-in and ignores them during builds", () => {
    const defaults = { mcp: false, cdp: false, headless: false };
    expect(resolveDevExperiments(dev())).toMatchObject(defaults);
    expect(resolveDevExperiments(parseCliArgs(["build"]), { mcp: true, headless: true })).toMatchObject(defaults);
    expect(resolveDevExperiments(dev(), { mcp: true })).toMatchObject({ mcp: true, cdp: true });
    expect(resolveDevExperiments(dev("--mcp"), { cdp: false }).cdp).toBe(false);
  });

  it("lets CLI arguments override individual settings and ports", () => {
    const config = { mcp: { port: 24001 }, cdp: { port: 24002 }, headless: true };
    expect(resolveDevExperiments(dev(), config)).toEqual({
      mcp: true, mcpPort: 24001, cdp: true, cdpPort: 24002, headless: true,
    });
    expect(resolveDevExperiments(dev("--no-mcp", "--no-headless", "--cdp-port=25100"), config))
      .toMatchObject({ mcp: false, mcpPort: undefined, cdp: true, cdpPort: 25100, headless: false });
    expect(resolveDevExperiments(dev("--mcp-port", "25000", "--no-cdp"), config))
      .toMatchObject({ mcp: true, mcpPort: 25000, cdp: false, cdpPort: undefined });
    expect(resolveDevExperiments(dev("--no-mcp", "--mcp", "--no-headless", "--headless"), config))
      .toMatchObject({ mcp: true, mcpPort: 24001, headless: true });
  });

  it("rejects malformed JavaScript config instead of opening a port", () => {
    for (const config of [null, [], true, { mcp: "false" }, { headless: 1 }, { cdp: {} },
      { mcp: { port: 0 } }, { cdp: { port: 65536 } }, { mcp: { port: 2.5 } }]) {
      expect(() => resolveDevExperiments(dev(), config as never)).toThrow(/experiments/);
    }
  });
});

describe("CliParser", () => {
  const parser = new CliParser();

  describe("parse", () => {
    it("parses dev as default command", () => {
      const r = parseCliArgs(["dev"]);
      expect(r.command).toBe("dev");
      expect(r.browser).toBeUndefined();
    });

    it("parses build command", () => {
      const r = parseCliArgs(["build"]);
      expect(r.command).toBe("build");
      expect(r.browserSpecified).toBe(false);
    });

    it("parses -b chromium / -b firefox", () => {
      const r1 = parseCliArgs(["build", "-b", "chromium"]);
      expect(r1.browser).toBe("chromium");
      expect(r1.launch).toBe("chromium");
      expect(r1.browserSpecified).toBe(true);
      const r2 = parseCliArgs(["build", "--browser=firefox"]);
      expect(r2.browser).toBe("firefox");
      expect(r2.launch).toBe("firefox");
      expect(r2.browserSpecified).toBe(true);
    });

    it("maps zen to firefox manifest target but preserves zen launch target", () => {
      const r = parseCliArgs(["dev", "-b", "zen"]);
      expect(r.browser).toBe("firefox");
      expect(r.launch).toBe("zen");
    });

    it("maps chrome/brave/edge/etc to chromium but preserves launch target", () => {
      const r1 = parseCliArgs(["build", "-b", "chrome"]);
      expect(r1.browser).toBe("chromium");
      expect(r1.launch).toBe("chrome");
      const r2 = parseCliArgs(["build", "-b", "edge"]);
      expect(r2.browser).toBe("chromium");
      expect(r2.launch).toBe("edge");
      const r3 = parseCliArgs(["build", "-b", "brave"]);
      expect(r3.browser).toBe("chromium");
      expect(r3.launch).toBe("brave");
    });

    it("parses -c/--cache", () => {
      const r = parseCliArgs(["build", "-c"]);
      expect(r.cache).toBe(true);
      const r2 = parseCliArgs(["build", "--cache"]);
      expect(r2.cache).toBe(true);
    });

    it("parses --no-cache", () => {
      const r = parseCliArgs(["build", "--no-cache"]);
      expect(r.cache).toBe(false);
    });

    it("uses last cache flag when both cache flags are present", () => {
      const r1 = parseCliArgs(["build", "--cache", "--no-cache"]);
      expect(r1.cache).toBe(false);
      const r2 = parseCliArgs(["build", "--no-cache", "--cache"]);
      expect(r2.cache).toBe(true);
    });

    it("does not force cache=false when --cache is omitted", () => {
      const r = parseCliArgs(["build"]);
      expect(r.cache).toBeUndefined();
    });

    it("parses --keep-browser-profile / --no-keep-browser-profile", () => {
      expect(parseCliArgs(["dev", "--keep-browser-profile"]).keepBrowserProfile).toBe(true);
      expect(parseCliArgs(["dev", "--no-keep-browser-profile"]).keepBrowserProfile).toBe(false);
      expect(parseCliArgs(["dev"]).keepBrowserProfile).toBeUndefined();
    });

    it("uses last keep-profile flag when both are present", () => {
      expect(parseCliArgs(["dev", "--keep-browser-profile", "--no-keep-browser-profile"]).keepBrowserProfile).toBe(false);
      expect(parseCliArgs(["dev", "--no-keep-browser-profile", "--keep-browser-profile"]).keepBrowserProfile).toBe(true);
    });

    it("parses --debug", () => {
      const r = parseCliArgs(["dev", "--debug"]);
      expect(r.debug).toBe(true);
      const r2 = parseCliArgs(["build"]);
      expect(r2.debug).toBeUndefined();
    });

    it("parses -r/--report", () => {
      const r = parseCliArgs(["build", "-r"]);
      expect(r.report).toBe(true);
      const r2 = parseCliArgs(["build", "--report"]);
      expect(r2.report).toBe(true);
      const r3 = parseCliArgs(["dev"]);
      expect(r3.report).toBeUndefined();
    });

    it("parses --no-open", () => {
      const r = parseCliArgs(["build", "--no-open"]);
      expect(r.open).toBe(false);
      const r2 = parseCliArgs(["dev"]);
      expect(r2.open).toBe(true);
      const r3 = parseCliArgs(["dev", "--no-open"]);
      expect(r3.open).toBe(false);
    });

    it("parses --port", () => {
      const r = parseCliArgs(["dev", "--port", "3001"]);
      expect(r.port).toBe(3001);
      const r2 = parseCliArgs(["dev", "--port=5173"]);
      expect(r2.port).toBe(5173);
    });

    it("throws on invalid --port", () => {
      expect(() => parseCliArgs(["dev", "--port", "0"])).toThrow(AddfoxError);
      expect(() => parseCliArgs(["dev", "--port=abc"])).toThrow(AddfoxError);
    });

    it("returns unknownBrowser when -b value is invalid", () => {
      const r = parseCliArgs(["build", "-b", "safari"]);
      expect(r.browser).toBeUndefined();
      expect(r.unknownBrowser).toBe("safari");
      expect(r.browserSpecified).toBe(true);
    });

    it("returns unknownBrowser for -b=invalid form", () => {
      const r = parseCliArgs(["build", "-b=unknown"]);
      expect(r.browser).toBeUndefined();
      expect(r.unknownBrowser).toBe("unknown");
    });

    it("parses -b=firefox (short equals format)", () => {
      const r = parseCliArgs(["dev", "-b=firefox"]);
      expect(r.browser).toBe("firefox");
    });

    it("parses --browser=chromium (long equals format)", () => {
      const r = parseCliArgs(["build", "--browser=chromium"]);
      expect(r.browser).toBe("chromium");
    });

    it("throws on unknown command", () => {
      expect(() => parseCliArgs(["unknown"])).toThrow(AddfoxError);
      try {
        parseCliArgs(["unknown"]);
      } catch (e) {
        expect((e as AddfoxError).code).toBe(ADDFOX_ERROR_CODES.UNKNOWN_COMMAND);
        expect((e as AddfoxError).details).toContain("unknown");
      }
    });

    it("rejects create as unknown command (handled before parseCliArgs)", () => {
      expect(() => parseCliArgs(["create"])).toThrow(AddfoxError);
      try {
        parseCliArgs(["create"]);
      } catch (e) {
        expect((e as AddfoxError).code).toBe(ADDFOX_ERROR_CODES.UNKNOWN_COMMAND);
        expect((e as AddfoxError).details).toContain("create");
      }
    });

    it("throws on invalid browser via assertSupportedBrowser", () => {
      expect(() => assertSupportedBrowser("safari")).toThrow(AddfoxError);
      try {
        assertSupportedBrowser("safari");
      } catch (e) {
        expect((e as AddfoxError).code).toBe(ADDFOX_ERROR_CODES.INVALID_BROWSER);
        expect((e as AddfoxError).details).toContain("safari");
      }
    });

    it("accepts valid browsers via assertSupportedBrowser", () => {
      expect(() => assertSupportedBrowser("chromium")).not.toThrow();
      expect(() => assertSupportedBrowser("chrome")).not.toThrow();
      expect(() => assertSupportedBrowser("firefox")).not.toThrow();
      expect(() => assertSupportedBrowser("zen")).not.toThrow();
    });

    it("parses --mcp, --mcp=<port>, and --mcp-port <port>", () => {
      expect(parseCliArgs(["dev"]).mcp).toBeUndefined();
      expect(parseCliArgs(["dev", "--mcp"])).toMatchObject({ mcp: true, mcpPort: undefined });
      expect(parseCliArgs(["dev", "--mcp=24000"])).toMatchObject({ mcp: true, mcpPort: 24000 });
      expect(parseCliArgs(["dev", "--mcp-port", "24001"])).toMatchObject({ mcp: true, mcpPort: 24001 });
      expect(parseCliArgs(["dev", "--mcp-port=24002"])).toMatchObject({ mcp: true, mcpPort: 24002 });
    });

    it("throws AddfoxError on invalid --mcp-port value", () => {
      expect(() => parseCliArgs(["dev", "--mcp-port", "abc"])).toThrow(AddfoxError);
      expect(() => parseCliArgs(["dev", "--mcp=99999"])).toThrow(AddfoxError);
    });
  });
});

describe("resolveKeepBrowserProfile", () => {
  it("defaults to false (fresh profile each run)", () => {
    expect(resolveKeepBrowserProfile({})).toBe(false);
  });

  it("CLI --keep-browser-profile wins over everything", () => {
    expect(
      resolveKeepBrowserProfile({
        cli: true,
        perBrowser: false,
        config: false,
        cliCache: false,
        configCache: false,
      })
    ).toBe(true);
    expect(resolveKeepBrowserProfile({ cli: false, perBrowser: true, config: true })).toBe(false);
  });

  it("browser.<name>.keepBrowserProfile overrides top-level config", () => {
    expect(resolveKeepBrowserProfile({ perBrowser: true, config: false })).toBe(true);
    expect(resolveKeepBrowserProfile({ perBrowser: false, config: true })).toBe(false);
  });

  it("top-level keepBrowserProfile beats deprecated cache", () => {
    expect(resolveKeepBrowserProfile({ config: false, cliCache: true, configCache: true })).toBe(false);
    expect(resolveKeepBrowserProfile({ config: true, configCache: false })).toBe(true);
  });

  it("deprecated CLI cache beats deprecated config cache", () => {
    expect(resolveKeepBrowserProfile({ cliCache: true, configCache: false })).toBe(true);
    expect(resolveKeepBrowserProfile({ cliCache: false, configCache: true })).toBe(false);
  });

  it("deprecated cache still honored when nothing else is set", () => {
    expect(resolveKeepBrowserProfile({ configCache: true })).toBe(true);
    expect(resolveKeepBrowserProfile({ cliCache: true })).toBe(true);
  });
});
