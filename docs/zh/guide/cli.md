---
title: CLI
---

# CLI

本页列出 `addfox` 支持的命令和参数。

## 基本用法

```bash
addfox <command> [options]
```

## 在 package.json 中配置 scripts

```json
{
  "scripts": {
    "dev": "addfox dev",
    "dev:firefox": "addfox dev -b firefox",
    "build": "addfox build",
    "build:chrome": "addfox build -b chrome",
    "test": "addfox test"
  }
}
```

## 命令

| 命令 | 说明 |
|------|------|
| `dev` | 启动开发模式，支持热更新。 |
| `build` | 执行生产构建。 |
| `test` | 运行测试，参数会透传给 rstest。 |
| `logs` | 查询开发会话日志（支持 `--json`、`--follow`、`--all`、`--level`、`--context`、`--limit`）。 |
| `mcp init` | 写入或刷新本地 MCP 服务的 `.mcp.json` 配置（开发服务运行时读取 `.addfox/session.json` 中的实际端口）。 |

> `addfox test` 从 `rstest.config.*` 或 `addfox.config` 的 [`test`](/zh/config/test) 字段读取测试配置；两者同时存在时 `rstest.config.*` 优先。

## 常用参数

| 参数 | 内置默认值 | 对应 `addfox.config` 字段 | 说明 |
|------|------------|---------------------------|------|
| `-b, --browser <browser>` | `chromium` | 无直接字段（影响目标与启动） | 指定目标或启动的浏览器，见下方[支持的浏览器列表](#支持的浏览器列表)。 |
| `--port <port>` | `3000` | 无直接字段 | Rsbuild dev server 端口，只对 `dev` 生效。 |
| `--keep-browser-profile` | `false` | `keepBrowserProfile` | 跨启动保留浏览器 profile。默认每次启动都用全新 profile。 |
| `--no-keep-browser-profile` | `false`（仅当前命令） | `keepBrowserProfile` | 本次运行使用全新浏览器 profile。 |
| `-r, --report` | `false` | `report` | 启用 Rsdoctor 构建分析报告。 |
| `--no-open` | `false`（即默认自动打开） | 无直接字段 | 构建或开发时不自动打开浏览器。 |
| `--debug` | `false`（随 `--mcp` 开启） | `debug` | 在 dev 模式下输出 AI 友好的详细错误块，并写入 `.addfox/error.md`（dev 默认已记录运行时事件）。 |
| `--mcp` / `--no-mcp` | `false` | [`experiments.mcp`](/zh/config/experiments) | 启动本地 MCP 服务，默认端口为 `23334`。除非显式设置 `debug: false`，否则同时开启详细错误输出。 |
| `--mcp-port <port>` | `23334` | [`experiments.mcp.port`](/zh/config/experiments) | 指定本地 MCP 服务端口，隐含开启 `--mcp`。 |
| `--cdp` / `--no-cdp` | 随 `--mcp` 开启 | [`experiments.cdp`](/zh/config/experiments) | 仅为 Addfox 启动的 Chromium 浏览器开放本地调试端口，默认从 `19222` 开始查找可用端口。Firefox 使用 RDP。 |
| `--cdp-port <port>` | `19222` | [`experiments.cdp.port`](/zh/config/experiments) | 指定本地 CDP 端口（占用时自动顺延），隐含开启 `--cdp`。 |
| `--headless` / `--no-headless` | `false` | [`experiments.headless`](/zh/config/experiments) | 以无头模式启动 Chromium 或 Firefox。`--no-open` 会跳过浏览器启动。 |
| `--help` | - | - | 显示帮助。 |
| `--version` | - | - | 显示版本号。 |

> `-c, --cache` 和 `--no-cache` 是 `--keep-browser-profile` / `--no-keep-browser-profile` 的废弃别名。仍然可用，但终端会打印 deprecated 警告。

## 支持的浏览器列表

`-b, --browser` 支持下面这些浏览器：

| 浏览器 | 说明 |
|--------|------|
| `chromium` | Chromium（默认） |
| `chrome` | Google Chrome |
| `edge` | Microsoft Edge |
| `brave` | Brave Browser |
| `vivaldi` | Vivaldi |
| `opera` | Opera |
| `santa` | Santa Browser |
| `arc` | Arc Browser |
| `yandex` | Yandex Browser |
| `browseros` | BrowserOS |
| `custom` | 自定义浏览器（需在配置中指定 `browser.custom`） |
| `firefox` | Mozilla Firefox |

## 示例

```bash
# Chromium 开发模式
addfox dev -b chromium

# 指定 dev server 端口
addfox dev --port 3100 -b edge

# Firefox 开发 + 详细错误块与 .addfox/error.md
addfox dev -b firefox --debug

# 开启本地 MCP 服务、CDP 端口并以无头模式运行 Chromium
addfox dev --mcp --headless

# 查询开发会话日志（普通的 addfox dev 也可使用）
addfox logs --json --limit 50

# 生成或刷新本地 MCP 服务的 .mcp.json 配置
addfox mcp init

# 生产构建
addfox build -b chrome

# 构建但不自动打开浏览器
addfox build -b chrome --no-open

# 生成构建分析报告
addfox build -r
```

## 入口路径与 HTML 模板

传给 `entry` 的入口路径可以是**脚本**（`.ts/.tsx/.js/.jsx`），也可以是 **HTML 模板**（`.html`）。

- **脚本路径**：框架把这个脚本当作构建入口，需要 HTML 的入口会自动生成页面。
- **HTML 路径**：入口路径可以写成 `popup/index.html`，但你还要告诉框架真正的入口脚本。有两种做法：
  - 在 HTML 的 `<script type="module">` 标签上加 `data-addfox-entry`；
  - 在 HTML 旁边放一个同名脚本（`index.ts` / `index.tsx`），由框架自动解析。

详细示例见 [基于配置的入口](/zh/guide/entry/config-based)。

## 说明

- `--debug` 主要作用于 `dev` 模式。
- Dev 会话会将元数据写入 `.addfox/session.json`（含用于本地控制帧鉴权的随机 `sessionToken`），并将运行时事件写入 `.addfox/logs.ndjson`（5 MB 轮转）。
- 交互式快捷键（`r` 重载、`o` 重新打开）仅在 TTY 终端下启用；非 TTY / CI 环境会自动跳过，避免 stdin EOF 导致 dev server 退出。
- 默认每次启动都用全新 profile。要保留登录态之类的状态，用 `--keep-browser-profile`，或在配置文件里设 `keepBrowserProfile: true`（也可以用 `browser.<name>.keepBrowserProfile` 按浏览器单独覆盖）。
- `-b/--browser` 没有单独的 config 字段，属于命令级选择。

## 终端输出与加载指示器

在 dev 首次编译、生产构建和启动浏览器期间，Addfox 会在终端显示一个加载动画。非 TTY 环境、CI 环境（`CI=true`）或开启详细日志时会自动关闭：

```bash
ADDFOX_VERBOSE=1 addfox dev
ADDFOX_VERBOSE=1 addfox build
```
