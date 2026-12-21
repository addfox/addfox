# experiments

:::warning 実験的な機能
今後のバージョンで項目名、既定値、動作が変わる場合や、項目が削除される場合があります。更新前に変更履歴を確認してください。
:::

`addfox.config.ts` のトップレベルに `experiments` を設定します。`addfox dev` のみに適用されます。次の例ではローカル MCP サーバーを起動し、ブラウザを表示して CDP を無効にします。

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

| 項目 | 既定値 | 動作 |
| --- | --- | --- |
| [`mcp`](/ja/guide/ai/mcp) | `false` | ローカル MCP サーバーを起動します。既定ポートは `23334` です。`debug: false` を設定しない限り詳細なエラーを出力します。 |
| `cdp` | `mcp` に従う | Addfox が起動した Chromium 用に `19222` からローカルデバッグポートを探します。Firefox は RDP を使います。 |
| `headless` | `false` | Chromium または Firefox をヘッドレスで起動します。`--no-open` で起動を省略します。 |

`mcp` と `cdp` には真偽値または `{ port: 24000 }` を指定します。ポート指定で機能が有効になります。1〜65535 の整数を使用してください。`headless` は真偽値のみです。

## CLI オプション

CLI の指定が優先されます。次のコマンドは今回のみ MCP を無効にし、ヘッドレスモードを有効にします。ブラウザの起動設定を変更したら開発プロセスを再起動してください。

```bash
addfox dev --no-mcp --headless
```

[`--mcp` · `--cdp` · `--headless`](/ja/guide/cli)
