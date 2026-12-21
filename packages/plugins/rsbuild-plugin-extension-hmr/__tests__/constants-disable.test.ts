import { describe, expect, it } from "@rstest/core";

import { getEntryTag, HMR_INVALIDATE_PREPEND } from "../src/constants.ts";
import {
  buildReloadEntryTest,
  clearPathCache,
  normalizePathForCompare,
  transformCodeToDisableHmr,
} from "../src/hmr/disable.ts";

describe("hmr constants & disable", () => {
  it("getEntryTag returns tag for background/content and empty for others", () => {
    expect(getEntryTag("background")).toBe("/* addfox-entry:background */");
    expect(getEntryTag("content")).toBe("/* addfox-entry:content */");
    expect(getEntryTag("popup")).toBe("");
  });

  it("normalizePathForCompare returns normalized unix-style path and caches", () => {
    const p = "C:\\tmp\\addfox-disable\\entry.js";
    const a = normalizePathForCompare(p);
    const b = normalizePathForCompare(p);
    expect(a).toBe(b);
    expect(a).toContain("/tmp/addfox-disable/entry.js");
  });

  it("clearPathCache clears cache without throwing", () => {
    expect(() => clearPathCache()).not.toThrow();
  });

  it("transformCodeToDisableHmr returns original code when entries array is empty", () => {
    const code = "console.log('x')";
    expect(transformCodeToDisableHmr("/any/path.js", [], code)).toBe(code);
  });

  it("transformCodeToDisableHmr returns original code when no entry matches path", () => {
    const code = "console.log('x')";
    expect(
      transformCodeToDisableHmr("/target.js", [{ name: "background", path: "/other.js" }], code)
    ).toBe(code);
  });

  it("transformCodeToDisableHmr prepends entry tag + HMR invalidate when entry matches", () => {
    const code = "console.log('x')";
    const resourcePath = "/tmp/entry.js";
    const transformed = transformCodeToDisableHmr(
      resourcePath,
      [{ name: "background", path: resourcePath }],
      code
    );

    expect(transformed).toContain(getEntryTag("background"));
    expect(transformed).toContain("module.hot.invalidate()");
    expect(transformed).toContain(code);
    expect(transformed.endsWith(code)).toBe(true);
    expect(transformed).toContain(HMR_INVALIDATE_PREPEND.trim());
  });

  it("buildReloadEntryTest returns null for empty list and matches only exact entry paths", () => {
    expect(buildReloadEntryTest([])).toBeNull();

    const bgPath = normalizePathForCompare("/tmp/app/background/index.ts");
    const contentPath = normalizePathForCompare("/tmp/app/content/index.ts");
    const regex = buildReloadEntryTest([
      { name: "background", path: bgPath },
      { name: "content", path: contentPath },
    ]);
    expect(regex).toBeInstanceOf(RegExp);
    expect(regex!.test(bgPath)).toBe(true);
    expect(regex!.test(bgPath.replace(/\//g, "\\"))).toBe(true);
    expect(regex!.test(contentPath)).toBe(true);
    expect(regex!.test("/tmp/app/popup/index.tsx")).toBe(false);
    expect(regex!.test("/tmp/node_modules/react/index.js")).toBe(false);
    expect(regex!.test(`${bgPath}.map`)).toBe(false);
  });
});

