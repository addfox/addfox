import { test, expect } from "../fixtures/agent";

test("monitor reports a failed content request once and ignores successful retries", async ({ project }) => {
  project.write("app/content.ts", `
    document.addEventListener("request", async () => {
      const response = await fetch("https://fixture.test/api", { method: "POST" });
      document.querySelector("#status").textContent = String(response.status);
      console.info("request finished " + response.status);
    });
  `);
  await project.start("--debug");
  const page = await project.attach();
  const url = "https://fixture.test/api";
  let status = 503;
  await page.route(url, route => route.fulfill({ status, body: "fixture" }));
  const request = async () => {
    await page.evaluate(() => document.dispatchEvent(new Event("request")));
    await expect(page.locator("#status")).toHaveText(String(status));
    await expect.poll(async () => (await project.call("query_events", {
      context: ["content"], level: ["info"], contains: "request finished " + status,
    })).count).toBe(1);
  };
  await request();
  const query = { context: ["content"], kind: ["network"], format: "full" };
  const failures = await project.call("query_events", query);
  expect(failures.events).toMatchObject([{ url, status, method: "POST", level: "error" }]);
  status = 200;
  await request();
  expect((await project.call("query_events", { ...query, since: failures.lastSeq })).events).toEqual([]);
});
