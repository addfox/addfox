---
name: addfox-skills
description: Addfox 官方 Skills 库的使用说明，包含安装命令、技能列表与仓库结构。
---

# Skills

这个仓库提供一组可安装的 Addfox 扩展开发 Skills，覆盖迁移、最佳实践、功能实现、调试、测试、性能、安全和上架。

## 安装

通过 `addfox create` 创建的项目已自动配置好 `AGENTS.md` 和 `.mcp.json`。在已有项目中，可在项目根目录运行 `addfox mcp init` 生成或刷新本地 MCP 服务的 `.mcp.json` 配置：

```bash
addfox mcp init
```

通过以下命令从 GitHub 安装完整的官方 Skills 库：

```bash
# 安装全部 skills
npx skills add addfox/skills

# 只装指定的几个
npx skills add addfox/skills --skill migrate-to-addfox
npx skills add addfox/skills --skill addfox-debugging

# 先看看有哪些可用
npx skills add addfox/skills --list
```

也可以用完整的 GitHub URL：

```bash
npx skills add https://github.com/addfox/skills
```

## Skills 列表

| Skill | 用途 |
|-------|------|
| **migrate-to-addfox** | 把现有项目从 WXT、Plasmo、Extension.js 或无框架方案迁到 Addfox。 |
| **addfox-best-practices** | Addfox 项目的写法约定：入口、配置、manifest、权限、跨浏览器、框架样式、消息通信等。 |
| **extension-functions-best-practices** | 各种扩展功能怎么实现：音视频、图片、下载、AI、翻译、密码管理、Web3 等。 |
| **convert-web-pages-to-browser-extensions** | 把现有网页改造成扩展入口页，支持 popup、options、sidepanel、devtools、newtab 和自定义入口。 |
| **addfox-debugging** | 排查构建和运行期问题，结合终端输出、`.addfox/error.md`、`.addfox/meta.md` 定位。 |
| **addfox-testing** | 测试做法：单元测试与 E2E 测试怎么选、怎么配。 |
| **addfox-performance-and-bundle** | 优化构建速度、HMR 延迟、包体积和运行时开销（Rsbuild 2.3+、`newCache`、Rsdoctor）。 |
| **addfox-security-hardening** | 安全加固：CSP、`web_accessible_resources`、content script 隔离、postMessage 校验、环境变量作用域。 |
| **addfox-store-publishing** | 上架准备与自查：Chrome Web Store、Edge Add-ons、Firefox AMO 的权限、隐私声明、MV3 政策与打包。 |

## 什么时候使用 MCP

Skills 中的 MCP 闭环遵循以下判断规则（详见 `addfox-best-practices` → `rules/dev-mcp-loop.md`）：

1. **是否为 Addfox 项目**：检查 `addfox.config.*` 或 `package.json` 中的 `addfox` 依赖；非 Addfox 项目不使用 Addfox MCP。
2. **版本是否支持**：安装版本需 **`addfox >= 0.2.10`**（由独立包 `@addfox/mcp` 提供，`npx addfox --help` 可见 `--mcp`）。旧版本可升级 Addfox，或改用 `addfox dev --debug` + `.addfox/error.md` / `.addfox/meta.md`。
3. **场景是否需要**：接入/校验 `chrome.*` API 与权限、排查运行时报错、热重载与实时验证时使用 MCP；纯 UI 样式微调、类型/文档修改、`addfox build` 打包、`addfox test`、上架自查与安全审查无需启动 MCP。

## 仓库结构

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

## 说明

- 用 `skills` CLI 安装后，Skills 会复制到项目的技能目录（如 `.cursor/skills/` 或 `.agents/skills/`）。
- 可以先全量装，再按团队需要把不常用的删掉。
