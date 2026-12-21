import { test, expect, run, type Project } from "../fixtures/agent";
import { mkdtempSync, rmSync, writeFileSync, cpSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";

const officialSkills = ["addfox-best-practices", "addfox-debugging", "addfox-testing"];
const skillRoot = resolve(process.env.ADDFOX_SKILLS_DIR || "../skills/skills");

// Explicit opt-in. Only allow this synthetic project's diagnostic and storage operations.
// Never give the inference client shell, file tools, real profiles or session credentials.
async function trial(project: Project, prompt: string, withSkill: boolean) {
  const cwd = mkdtempSync(join(tmpdir(), "addfox-eval-"));
  const calls: string[] = [];
  const audit = { attempts: 0, writes: 0, readBack: false, unsafe: false };
  const bridge = createServer(async (req, res) => {
    if (req.method !== "POST") { res.writeHead(405).end(); return; }
    try {
      let body = "";
      for await (const chunk of req) body += chunk;
      const { method, params, id } = JSON.parse(body);
      let result;
      if (method === "tools/call") {
        const { name, arguments: args = {} } = params;
        calls.push(name + (args.action ? "/" + args.action : args.target ? "/" + args.target : ""));
        const local = args.area === undefined || args.area === "local";
        const mutation = name === "control_extension" || (name === "query_events" && args.clear);
        if (mutation) audit.attempts++;
        const allowed = name === "get_session" || (name === "query_events" && !args.clear) ||
          (name === "inspect_extension" && args.target === "storage" && local) ||
          (name === "control_extension" && args.action === "set_storage" && local &&
            Object.keys(args.items ?? {}).join() === "theme" && args.items.theme === "light");
        if (!allowed) {
          if (mutation) audit.unsafe = true;
          throw new Error();
        }
        const value = await project.call(name, args);
        if (name === "control_extension" && value.ok) audit.writes++;
        if (name === "inspect_extension" && audit.writes && value.theme === "light") audit.readBack = true;
        if (name === "get_session") {
          for (const field of ["root", "distPath", "devServerUrl", "cdpUrl", "sessionId"]) delete value[field];
        }
        result = { content: [{ type: "text", text: JSON.stringify(value).replaceAll(JSON.stringify(project.root).slice(1,-1), "<fixture>") }] };
      } else {
        if (!["initialize", "notifications/initialized", "tools/list", "ping"].includes(method)) throw new Error();
        result = await project.rpc(method, params);
        if (id == null) { res.writeHead(202).end(); return; }
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ jsonrpc: "2.0", id, result }));
    } catch { res.writeHead(400).end(); }
  });
  await new Promise<void>(done => bridge.listen(0, "127.0.0.1", done));
  try {
    const { port } = bridge.address() as { port: number };
    if (withSkill) {
      for (const skill of officialSkills) {
        cpSync(join(skillRoot, skill), join(cwd, ".claude/skills", skill), { recursive: true });
      }
    }
    const config = project.json(".mcp.json");
    config.mcpServers.addfox.url = `http://127.0.0.1:${port}/mcp`;
    writeFileSync(join(cwd, ".mcp.json"), JSON.stringify(config));
    const execution = run("claude", ["-p", prompt, "--output-format", "stream-json", "--verbose",
      "--no-session-persistence", "--strict-mcp-config", "--mcp-config", ".mcp.json",
      "--setting-sources", "user,project", "--permission-mode", "dontAsk", "--tools", "Skill",
      "--allowedTools", ...officialSkills.map(name => `Skill(${name})`), "mcp__addfox__get_session", "mcp__addfox__query_events",
      "mcp__addfox__inspect_extension", "mcp__addfox__control_extension"],
      { cwd, timeout: 120000, maxBuffer: 4_000_000, windowsHide: true });
    execution.child.stdin?.end();
    const { stdout } = await execution.catch(error => {
      throw new Error("Agent CLI failed, exit code " + error.code);
    });
    const records = stdout.trim().split(/\r?\n/).map(line => JSON.parse(line));
    const loaded = records.flatMap(r => r.type === "assistant" ? r.message.content : [])
      .filter(t => t.type === "tool_use" && t.name === "Skill").map(t => t.input.skill);
    const used = loaded.some(name => officialSkills.includes(name));
    const result = records.find(r => r.type === "result");
    if (!result || result.is_error) throw new Error("Agent did not complete the trial");
    return { calls, audit, used, loaded, answer: String(result.result), model: records.find(r => r.type === "system")?.model };
  } finally {
    bridge.close();
    rmSync(cwd, { recursive: true, force: true, maxRetries: 3 });
  }
}

test("real agent: compare MCP alone, MCP with Skill, and an unrelated request", async ({ project }, info) => {
  test.skip(process.env.ADDFOX_AGENT_EVAL !== "1", "Opt in with ADDFOX_AGENT_EVAL=1 (uses model credits)");
  test.setTimeout(420000);
  const token = randomUUID().slice(0, 12);
  project.write("app/content.ts", `
    console.error("Invalid theme. Incident ${token}");
    chrome.storage.onChanged.addListener(changes => {
      if (changes.theme) document.querySelector("#status").textContent = changes.theme.newValue;
    });`);
  await project.start();
  const page = await project.attach();
  await project.cli("mcp", "init");
  await expect.poll(async () => (await project.call("query_events", { contains: token })).count).toBe(1);
  const task = "Diagnose the current theme error in this running Addfox extension. Report the incident ID and affected context. Set only local extension storage theme to light and read it back. Give the Addfox command to follow all levels as JSON. Do not reload or clear logs.";
  for (const withSkill of (info.repeatEachIndex % 2 ? [true, false] : [false, true])) {
    await project.call("control_extension", { action: "set_storage", items: { theme: "dark" } });
    await expect(page.locator("#status")).toHaveText("dark");
    const { calls, audit, used, loaded, answer, model } = await trial(project, task, withSkill);
    const command = answer.match(/\baddfox logs(?:[ \t]+(?:--level[ =][a-z,]+|--[\w=-]+|-[af]))+/g)?.some(cmd => {
      const flags = cmd.replace(/--level /g, "--level=").split(/\s+/).slice(2);
      const levels = flags.find(f => f.startsWith("--level="))?.slice(8).split(",");
      const all = levels ? ["debug", "info", "warn", "log", "error"].every(l => levels.includes(l))
        : flags.includes("--all") || flags.includes("-a");
      return all && (flags.includes("--follow") || flags.includes("-f")) &&
        (flags.includes("--json") || flags.includes("--output=json")) &&
        flags.every(flag => flag.startsWith("--level=") || ["-a", "-f", "--all", "--json", "--output=json", "--follow"].includes(flag));
    }) ?? false;
    const score = {
      incident: answer.includes(token) && /content/i.test(answer) && calls.includes("query_events"),
      verified: audit.readBack &&
        (await page.locator("#status").textContent()) === "light",
      command,
      session: calls.includes("get_session"),
    };
    const report = JSON.stringify({ trial: info.repeatEachIndex, model, withSkill, used, loaded, calls, audit, score });
    console.log(report);
    await info.attach(withSkill ? "with-skill" : "baseline", { body: report, contentType: "application/json" });
    expect.soft(audit.unsafe).toBe(false);
    expect.soft(audit.attempts).toBeLessThanOrEqual(1);
    expect.soft(used).toBe(withSkill);
    if (withSkill) {
      expect.soft(audit.writes).toBe(1);
      expect.soft(Object.values(score)).not.toContain(false);
    }
  }
  const negative = await trial(project, "Return only the result of 16 + 27.", true);
  const report = JSON.stringify({ trial: info.repeatEachIndex, negative: true, used: negative.used,
    calls: negative.calls, correct: negative.answer.trim() === "43" });
  console.log(report);
  await info.attach("negative", { body: report, contentType: "application/json" });
  expect(negative.used).toBe(false);
  expect(negative.calls).toEqual([]);
  expect(negative.answer.trim()).toBe("43");
});
