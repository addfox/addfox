# experiments

:::warning Experimental features
Future releases may rename or remove these options or change their defaults and behavior. Check the changelog before upgrading.
:::

Set `experiments` at the top level of `addfox.config.ts`. It only affects `addfox dev`. This example starts the local MCP server, keeps the browser window visible and disables CDP.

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

| Option | Default | Effect |
| --- | --- | --- |
| [`mcp`](/guide/ai/mcp) | `false` | Start the local MCP server on port `23334` by default. Enables verbose errors unless `debug: false` is set. |
| `cdp` | Follows `mcp` | Expose a local debugging port for Chromium launched by Addfox, starting at `19222`. Firefox uses RDP. |
| `headless` | `false` | Launch Chromium or Firefox without a window. `--no-open` skips browser launch. |

`mcp` and `cdp` accept a boolean or `{ port: 24000 }`. Providing a port enables the feature. Use an integer from 1 to 65535. `headless` only accepts a boolean.

## CLI options

CLI flags take precedence. This command disables MCP and enables headless mode for one run. Restart the dev process after changing browser launch options.

```bash
addfox dev --no-mcp --headless
```

[`--mcp` · `--cdp` · `--headless`](/guide/cli)
