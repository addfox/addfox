import { test, expect } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";
import { resolve, sep } from "node:path";

test.skip(!existsSync("docs/doc_build/index.html"), "Build docs first with pnpm run e2e:docs");

test.beforeEach(async ({ page }) => {
  const root = resolve("docs/doc_build");
  await page.route("**/*", route => {
    const { hostname, pathname } = new URL(route.request().url());
    const file = resolve(root, "." + pathname + (pathname.endsWith("/") ? "index.html" : ""));
    if (hostname !== "docs.test" || !file.startsWith(root + sep) || !existsSync(file)) return route.abort();
    return route.fulfill({ path: file });
  });
});

test("Chinese home keeps the tilted masked track and unmounts each outgoing slide", async ({ page }) => {
  await page.goto("https://docs.test/zh/");
  const carousel = page.locator(".addfox-browser-carousel");
  await expect(carousel).toBeVisible();
  await expect(page.locator("body")).toContainText("Agent 友好");
  await expect(carousel).toHaveCSS("mask-image", /linear-gradient/);
  await expect(carousel).toHaveCSS("transform", /matrix3d/);
  const slides = carousel.locator(":scope > div > div > div");
  await expect(slides).toHaveCount(1, { timeout: 10000 });
  await expect(slides).toHaveCount(2, { timeout: 12000 });
  await expect(slides).toHaveCount(1);
});

test("all six localized experiments references warn users and show the dev options", async ({ page }) => {
  for (const prefix of ["", "/zh", "/es", "/ja", "/ko", "/ru"]) {
    await page.goto("https://docs.test" + prefix + "/config/experiments.html");
    await expect(page.locator("h1").first()).toContainText("experiments");
    await expect(page.locator('[class*="warning"]').first()).toBeVisible();
    for (const feature of ["mcp", "cdp", "headless"]) {
      await expect(page.locator("body")).toContainText(feature);
    }
  }
});

test("custom requirements and selected tools are copied exactly as previewed", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("https://docs.test/zh/");
  const card = page.locator(".addfox-agent-prompt");
  const field = card.getByRole("textbox", { name: /浏览器扩展/ });
  const preview = card.locator(".addfox-prompt-preview");
  const copy = card.getByRole("button", { name: /Prompt/ });
  await expect(field).toHaveValue(/稍后阅读/);
  await expect(preview).toContainText("--style none --unit --skills");
  const custom = "保存 $& 和 {name}，保留 {create}。\n允许撤销。";
  await field.fill(custom);
  await card.locator("input").fill("tab-notes");
  for (const [i, option] of ["pnpm", "vue", "js", "unocss"].entries()) {
    await card.locator("select").nth(i).selectOption(option);
  }
  await expect(preview).toContainText("pnpm dlx addfox@latest create tab-notes --framework vue --language js --style unocss --unit --skills");
  await expect(preview).toContainText("pnpm exec addfox logs --follow --all --json");
  await expect(preview).not.toContainText("稍后阅读");
  await copy.click();
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard.replaceAll("\r\n", "\n")).toBe(await preview.textContent());
  expect(clipboard.replaceAll("\r\n", "\n")).toContain(custom);
  expect(await card.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await field.fill("   ");
  await expect(preview).toContainText("先问我");
  await card.getByRole("button", { name: "恢复示例" }).click();
  await expect(preview).toContainText("稍后阅读");
  await expect(preview).toContainText("tab-notes");
  await card.locator("input").fill("../bad; echo");
  await expect(copy).toBeDisabled();
  await expect(card.getByRole("alert")).toBeVisible();
});

test("localized default prompts match the plain text supplied to agents", async ({ page }) => {
  for (const prefix of ["", "/zh", "/es", "/ja", "/ko", "/ru"]) {
    for (const guide of ["install", "introduction"]) {
      await page.goto("https://docs.test" + prefix + "/guide/" + guide + ".html");
      const preview = page.locator(".addfox-prompt-preview");
      await expect(preview).toContainText("addfox mcp init");
      const text = await preview.innerText();
      expect(text).toContain("addfox-best-practices");
      expect(text).not.toContain("addfox-docs");
      expect(text).not.toMatch(/\{\w+\}|undefined/);
      const markdown = readFileSync(`docs/doc_build${prefix}/guide/${guide}.md`, "utf8").replaceAll("\r\n", "\n");
      expect(markdown.split(text)).toHaveLength(2);
      const fallback = page.locator("details").filter({ hasText: "addfox@latest create my-extension" }).first();
      expect((await fallback.textContent())?.replace(/\s+/g, " ")).toContain(text.replace(/\s+/g, " "));
    }
  }
});

test("clipboard denial leaves instructions and a selectable prompt", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  await page.goto("https://docs.test/guide/install.html");
  const card = page.locator(".addfox-agent-prompt");
  await card.getByRole("button", { name: "Copy Prompt" }).click();
  await expect(card.getByRole("status")).toContainText("manually");
  await expect(card.locator(".addfox-prompt-preview")).toHaveCSS("user-select", "all");
});
