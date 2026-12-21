
title: MCP 服务
---

# 本地 MCP 服务（`--mcp`）

:::warning 实验性功能
这些功能仍在试验中。后续版本可能更改字段名、默认值或行为，也可能移除选项。升级前请查看更新日志。 [experiments.mcp](/zh/config/experiments)
:::

Addfox 在 `addfox dev` 中内置了基于 **Streamable HTTP** 的本地 **MCP 服务**，让 AI 编程 Agent（Claude Code、Cursor、Windsurf、Antigravity 等）可以直接读取实时编译状态、获取跨上下文运行时报错、检查 manifest 与入口配置，并主动触发扩展重载。

MCP 服务与官方文档查询由独立 npm 包 **`@addfox/mcp`** 提供（自 `addfox >= 0.2.10` 起随 CLI 集成）。拆分为独立包后，MCP tools 与文档查询逻辑的迭代发布不再耦合 Rsbuild 构建插件；自定义脚本也可以通过 `import { startAddfoxMcpServer, queryOfficialExtensionDocs } from "@addfox/mcp"` 直接复用。

## 什么时候使用 MCP

- **建议使用**：接入或校验 `chrome.*` / `browser.*` API 与 manifest 权限、排查跨上下文运行时报错/网络请求失败/白屏、读取扩展 storage 与页面 DOM、重载扩展并验证零报错的闭环场景。
- **无需使用**：纯 UI 样式微调、纯类型/注释/文档修改、`addfox build` 生产打包、`addfox test` 单元测试、上架合规自查或静态安全审查。项目低于 `0.2.10` 时，可升级 Addfox，或改用 `addfox dev --debug` 配合 `.addfox/error.md`、`.addfox/meta.md` 排查。

## 启动方式

```bash
# 启动开发服务器并开启本地 MCP 服务（默认 http://127.0.0.1:23334/mcp，端口占用时自动顺延）
addfox dev --mcp

# 无头模式启动（适合 CI / 自动化 Agent），并指定 MCP 端口
addfox dev --mcp --headless --mcp-port 24000
```

- 仅监听本机回环地址（`127.0.0.1`），安全无外网暴露。
- 普通的 `addfox dev` 就会将运行时事件写入 `.addfox/logs.ndjson`（单文件 5 MB 轮转，内存缓冲上限 **500 条且不超过 1 MB**）；`--mcp` 在同一事件总线之上启动 MCP 端点，并默认开启 `debug` 详细错误输出（除非显式设置 `debug: false`）。
- 默认暴露一个本地 CDP 调试端口（默认 `19222`，可用 `--no-cdp` 关闭、`--cdp-port` 指定）。
- Dev server（默认 3000）、HMR WebSocket（默认 23333）与 MCP（默认 23334）在未显式指定端口时均支持占用自动顺延。
- 会话描述写入 `.addfox/session.json`（含 `sessionId`、`sessionToken`、`buildId`、`mcpUrl`、`cdpUrl`、`wsPort`、`pid`），可通过 `addfox logs --json` 查询运行日志。
- **本地鉴权**：控制 WebSocket 握手与事件上报均需校验当前会话的随机 `sessionToken`，并拒绝网页 Origin（`http://` / `https://`）连接。

## 接入 AI 编程工具

### Claude Code

```bash
claude mcp add --transport http addfox http://127.0.0.1:23334/mcp
```

### Cursor / 通用 MCP 配置（`mcp.json`）

通过 `addfox create` 创建的项目已自动生成 `.mcp.json`。在已有项目中，可运行 `addfox mcp init` 写入或刷新本地 MCP 端点配置：

```json
{
  "mcpServers": {
    "addfox": {
      "url": "http://127.0.0.1:23334/mcp"
    }
  }
}
```

### 与 chrome-devtools-mcp / Playwright 协同

`addfox dev --mcp` 启动后，`.addfox/session.json` 中的 `cdpUrl` 可直接被 `chrome-devtools-mcp`（`--browserUrl`）或 Playwright（`chromium.connectOverCDP(cdpUrl)`）接管，用于真实用户手势点击（如授予 `activeTab` 的工具栏点击）、截图与性能分析；Addfox MCP 则负责构建状态、跨上下文日志/异常/网络事件、权限检查与带 ACK 的重载。

## 内置 MCP Tools

| Tool 名称 | 功能说明 |
| :--- | :--- |
| `get_session` | 会话握手：返回 Addfox 版本、`sessionId`、`buildId`、编译状态与构建错误、浏览器连接状态（`browserAttached`）、`cdpUrl` 与事件计数。 |
| `query_events` | 统一查询跨上下文事件（`console` 日志、未捕获异常、失败网络请求）。支持 `kind`、`level`（默认 `["error", "warn"]`，查看完整控制台输出需传入全部级别）、`context`、`contains`、`since`（`current_build` / `previous_build` / 数字 `seq`）、`limit`（默认 20，最大 100）、`format`（`compact` / `full`）与 `clear`。 |
| `inspect_extension` | 读取扩展内部状态：`target: "manifest"`（解析后的 manifest 与入口）、`"storage"`（`chrome.storage`）、`"dom"`（扩展页或 content script 渲染后的 DOM 摘要）。 |
| `control_extension` | 执行开发动作并等待浏览器 ACK：`reload`（重载）、`clear_events`（清空事件）、`open_surface`（打开 popup/options/sidepanel）、`set_storage`。 |
| `query_extension_docs` | 实时拉取 Chrome / MDN 官方文档，并结合当前项目 `manifest.json` 与入口附带 `projectCheck`（缺失权限、推荐入口与配置片段）、`mv3Notes` 和 `firefoxCompatibility`。 |

> 旧工具名（`get_extension_status`、`get_runtime_errors`、`clear_runtime_errors`、`reload_extension`、`inspect_manifest_and_entries`）仍可作为别名调用，以保持兼容。
