---
title: 运行时监控
---

# 运行时监控

开发模式（`addfox dev`）下，Addfox 会自动向所有扩展入口注入轻量的运行时事件桥，采集控制台输出、未捕获异常、未处理的 Promise 拒绝以及失败的网络请求，供终端、本地日志文件和 MCP 工具统一使用。

## 采集内容

- **上下文**：`background`、`content`、`popup`、`options`、`sidepanel` 等所有入口
- **控制台**：`debug`、`log`、`info`、`warn`、`error`
- **异常**：未捕获的脚本错误与 `unhandledrejection`（100ms 内相同错误自动去重）
- **网络**：失败的 `fetch` / `XMLHttpRequest` 请求及 HTTP 4xx/5xx 响应

## 数据去向

1. **终端**：未捕获异常会实时打印。传入 `--debug`（或设置 `debug: true`）时，还会输出结构化的 AI 错误块，并写入 `.addfox/error.md`。
2. **NDJSON 日志文件**：所有事件追加写入 `.addfox/logs.ndjson`（达到 5 MB 自动轮转并保留一个备份）。内存事件缓冲上限严格限制为 **500 条且不超过 1 MB**。
3. **CLI 与 MCP**：终端可执行 `addfox logs` 查询日志；执行 `addfox dev --mcp` 后，AI Agent 可通过 `query_events` 实时查询。

## 查询日志

```bash
# 查看最近的日志（人类可读格式）
addfox logs

# 输出纯净 NDJSON（不打印启动横幅，适合脚本与 Agent 解析）
addfox logs --json

# 包含全部级别（debug/log/info/warn/error），默认仅输出错误与警告等关键级别
addfox logs --all --limit 100
```

## 本地安全

开发态服务仅监听本机回环地址 `127.0.0.1`。每次启动都会生成随机 `sessionToken`，保存在 `.addfox/session.json`（POSIX 下权限为 `0600`），控制 WebSocket 握手与事件上报均需携带该令牌；来自网页的 Origin（`http://` / `https://`）一律拒绝连接。

## Firefox 说明

Firefox 扩展运行机制与 Chromium 不同（尤其是后台脚本生命周期与调试通道），因此运行时行为可能与 Chromium 下不完全一致。\
如果发现 Firefox 下表现不一致，建议同时结合浏览器原生调试页（`about:debugging`）交叉确认。

## 注意事项

- 仅对开发模式生效（`addfox dev`）
- 生产构建会完全移除监控代码
- 事件数据仅保留在本地，不会自动上传

## 相关配置

- [`debug`](/zh/config/debug) — 详细错误块与 `.addfox/error.md` 开关
- [MCP 服务](/zh/guide/ai/mcp) — 供 AI 工具查询实时事件并控制扩展
