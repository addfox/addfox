import { describe, expect, it } from "@rstest/core";
import { mkdtempSync, rmSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";

import { getVersion, getRsbuildVersion, isVersionBelow } from "../src/utils/version.ts";

describe("cli utils/version", () => {
  it("getVersion returns a non-empty CLI version", () => {
    const v = getVersion();
    expect(typeof v).toBe("string");
    expect(v.length).toBeGreaterThan(0);
  });

  it("getRsbuildVersion resolves @rsbuild/core version from monorepo", () => {
    const root = mkdtempSync(join(tmpdir(), "addfox-cli-version-"));
    try {
      const v = getRsbuildVersion(root);
      expect(typeof v).toBe("string");
      expect(v).not.toBe("?");
      expect(v.length).toBeGreaterThan(0);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("isVersionBelow compares semver tuples accurately", () => {
    expect(isVersionBelow("2.2.1", "2.3.8")).toBe(true);
    expect(isVersionBelow("2.3.7", "2.3.8")).toBe(true);
    expect(isVersionBelow("2.3.8", "2.3.8")).toBe(false);
    expect(isVersionBelow("2.3.9", "2.3.8")).toBe(false);
    expect(isVersionBelow("3.0.0", "2.3.8")).toBe(false);
    expect(isVersionBelow("?", "2.3.8")).toBe(false);
  });
});

