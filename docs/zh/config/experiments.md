# experiments

:::warning 实验性功能
这些功能仍在试验中。后续版本可能更改字段名、默认值或行为，也可能移除选项。升级前请查看更新日志。
:::

在 `addfox.config.ts` 顶层设置 `experiments`，只对 `addfox dev` 生效。下面的配置开启本地 MCP 服务，保留浏览器窗口，并关闭 CDP。

```ts title="addfox.config.ts"
import { defineConfig } from "addfox";

export default defineConfig({
  experiments: {
    mcp: true,
    cdp: false,
    headless: false,
  },
});
```

| 字段 | 默认值 | 作用 |
| --- | --- | --- |
| [`mcp`](/zh/guide/ai/mcp) | `false` | 启动本地 MCP 服务，默认端口为 `23334`。除非显式设置 `debug: false`，否则同时开启详细错误输出。 |
| `cdp` | 跟随 `mcp` | 仅为 Addfox 启动的 Chromium 浏览器开放本地调试端口，默认从 `19222` 开始查找可用端口。Firefox 使用 RDP。 |
| `headless` | `false` | 以无头模式启动 Chromium 或 Firefox。`--no-open` 会跳过浏览器启动。 |

`mcp` 和 `cdp` 接受布尔值或 `{ port: 24000 }`。指定端口会启用对应功能，端口须为 1 到 65535 的整数。`headless` 只接受布尔值。

## 命令行参数

命令行参数优先。以下命令仅在本次运行中关闭 MCP 并启用无头模式。修改浏览器启动选项后，请重启开发进程。

```bash
addfox dev --no-mcp --headless
```

[`--mcp` · `--cdp` · `--headless`](/zh/guide/cli)
