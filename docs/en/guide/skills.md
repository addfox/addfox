---
name: addfox-skills
description: Installable skill library for Addfox extension development, with install commands, the skill list, and the repository layout.
---

# Skills

This repository ships a set of installable skills for building extensions with Addfox, covering migration, best practices, feature work, debugging, testing, performance, security, and store submission.

## Install

Projects created with `addfox create` come with `AGENTS.md` and `.mcp.json` pre-configured. In an existing project, run `addfox mcp init` from the project root to write or refresh `.mcp.json` for the local MCP server:

```bash
addfox mcp init
```

Install the full official skill library from GitHub:

```bash
# Install every skill
npx skills add addfox/skills

# Or install only the ones you need
npx skills add addfox/skills --skill migrate-to-addfox
npx skills add addfox/skills --skill addfox-debugging

# List what's available first
npx skills add addfox/skills --list
```

The full GitHub URL works too:

```bash
npx skills add https://github.com/addfox/skills
```

## Available Skills

| Skill | What it's for |
|-------|---------------|
| **migrate-to-addfox** | Moving an existing project from WXT, Plasmo, Extension.js, or a hand-rolled setup to Addfox. |
| **addfox-best-practices** | How Addfox projects are written: entries, config, manifest, permissions, cross-browser behavior, framework and styling setup, messaging. |
| **extension-functions-best-practices** | Implementing extension features: video, audio, images, downloads, AI, translation, password management, Web3. |
| **convert-web-pages-to-browser-extensions** | Turning an existing web page into an extension entry page: popup, options, sidepanel, devtools, newtab, or a custom entry. |
| **addfox-debugging** | Diagnosing build and runtime problems, using the terminal output, `.addfox/error.md`, and `.addfox/meta.md`. |
| **addfox-testing** | Testing practice: choosing between unit and E2E tests, and how to wire them up. |
| **addfox-performance-and-bundle** | Speeding up builds and HMR, and shrinking bundle size and runtime cost (Rsbuild 2.3+, `newCache`, Rsdoctor). |
| **addfox-security-hardening** | Hardening: CSP, `web_accessible_resources`, content script isolation, postMessage validation, and env variable scoping. |
| **addfox-store-publishing** | Preparing for review on Chrome Web Store, Edge Add-ons, and Firefox AMO: permissions, privacy disclosures, MV3 policy, and packaging. |

## When to Use MCP

MCP workflows in these skills apply only when:

1. The project is **based on Addfox** (`addfox.config.*` or `addfox` in `package.json`).
2. The installed version is **`addfox >= 0.2.10`** (powered by the standalone `@addfox/mcp` package; `npx addfox --help` lists `--mcp`). On older versions, upgrade Addfox or fall back to `addfox dev --debug` + `.addfox/error.md` / `.addfox/meta.md`.
3. The task involves `chrome.*` / `browser.*` API or permission lookups, runtime error debugging, or live reload verification. Skip MCP for pure CSS/UI tweaks, type/doc-only edits, `addfox build`, `addfox test`, store audits, and static security reviews.

## Repository Layout

```tree
skills/
├── migrate-to-addfox/
│   ├── SKILL.md
│   └── references/
├── addfox-best-practices/
│   ├── SKILL.md
│   ├── reference.md
│   └── rules/
├── extension-functions-best-practices/
│   ├── SKILL.md
│   ├── reference.md
│   └── rules/
├── convert-web-pages-to-browser-extensions/
│   ├── SKILL.md
│   ├── reference.md
│   └── examples.md
├── addfox-debugging/
│   ├── SKILL.md
│   └── reference.md
├── addfox-testing/
│   ├── SKILL.md
│   └── reference.md
├── addfox-performance-and-bundle/
│   └── SKILL.md
├── addfox-security-hardening/
│   └── SKILL.md
└── addfox-store-publishing/
    └── SKILL.md
```

## Notes

- After `skills CLI` installs them, skills are copied into your project skill directory, such as `.cursor/skills/` or `.agents/skills/`.
- Installing everything first and deleting what you don't need is fine.
