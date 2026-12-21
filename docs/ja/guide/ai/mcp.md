---
title: MCP サーバー
---

# ローカル MCP サーバー（`--mcp`）

:::warning 実験的な機能
今後のバージョンで項目名、既定値、動作が変わる場合や、項目が削除される場合があります。更新前に変更履歴を確認してください。 [experiments.mcp](/ja/config/experiments)
:::

Addfox には `addfox dev` 用の **Streamable HTTP MCP サーバー**が組み込まれており、AI コーディングエージェント（Claude Code、Cursor、Windsurf、Antigravity など）がビルド状態の確認、コンテキストを横断した実行時イベントの読み取り、解決済み manifest / エントリーの検査、拡張機能のリロードを直接実行できます。

MCP サーバーと公式ドキュメント検索は独立した **`@addfox/mcp`** パッケージとして提供されます（`addfox >= 0.2.10` から `@addfox/cli` に統合）。分離することで、Rsbuild プラグインと切り離して MCP ツールを独立したリリース周期で更新できます。

## MCP を使う場面

- **MCP を使う**: `chrome.*` / `browser.*` API や manifest 権限の統合・検証、実行時エラーやポップアップの白画面、ネットワーク失敗のデバッグ、修正後のリロードとエラーゼロの確認。
- **MCP を使わない**: 純粋な CSS/UI 調整、型やコメントのみの変更、本番ビルド（`addfox build`）、ユニットテスト（`addfox test`）、静的セキュリティレビュー。Addfox `< 0.2.10` の場合は Addfox をアップグレードするか、`addfox dev --debug` と `.addfox/error.md` / `.addfox/meta.md` を使用してください。

## MCP サーバーの起動

```bash
# dev サーバー + ローカル MCP サーバーを http://127.0.0.1:23334/mcp で起動（競合時は自動でポートを繰り上げ）
addfox dev --mcp

# CI / エージェント向けヘッドレスモード（MCP ポート指定）
addfox dev --mcp --headless --mcp-port 24000
```

- ループバック（`127.0.0.1`）にのみバインドされます。
- 通常の `addfox dev` でも実行時イベントは `.addfox/logs.ndjson`（5 MB ローテーション、メモリバッファは **500 件かつ 1 MB** 以内）に記録されます。`--mcp` は同じイベントバス上に MCP エンドポイントを起動し、`debug: false` が明示されない限り `debug` 詳細出力を有効にします。
- ループバック CDP エンドポイント（デフォルト `19222`、`--no-cdp` で無効化、`--cdp-port` で指定）を公開します。
- Dev サーバー（`3000`）、HMR WebSocket（`23333`）、MCP（`23334`）のポートは、明示的に固定しない限り競合時に自動で繰り上がります。
- セッションメタデータは `.addfox/session.json`（`sessionId`、`sessionToken`、`buildId`、`mcpUrl`、`cdpUrl`、`wsPort`、`pid`）に書き込まれます。ターミナルからは `addfox logs --json` でログを確認できます。
- **ローカル認証**: 制御 WebSocket のハンドシェイクとイベント送信にはセッションのランダムな `sessionToken` が必要で、Web ページの Origin（`http://` / `https://`）は拒否されます。

## コーディングエージェントの接続

### Claude Code

```bash
claude mcp add --transport http addfox http://127.0.0.1:23334/mcp
```

### Cursor / 汎用 MCP 設定（`mcp.json`）

`addfox create` で作成したプロジェクトには `.mcp.json` が生成済みです。既存のプロジェクトでは `addfox mcp init` を実行して `.mcp.json` を生成・更新します：

```json
{
  "mcpServers": {
    "addfox": {
      "url": "http://127.0.0.1:23334/mcp"
    }
  }
}
```

### chrome-devtools-mcp / Playwright との併用

`.addfox/session.json` の `cdpUrl` を `chrome-devtools-mcp --browserUrl <cdpUrl>` や Playwright の `chromium.connectOverCDP(cdpUrl)` に渡すことで、実際のユーザージェスチャークリック、スクリーンショット、パフォーマンストレースを実行しつつ、Addfox MCP でビルド状態やイベント、ACK 付きリロードを管理できます。

## 利用可能な MCP ツール

| ツール | 説明 |
| :--- | :--- |
| `get_session` | Addfox バージョン、`sessionId`、`buildId`、コンパイル状態/エラー、`browserAttached`、`cdpUrl`、イベント数を返すハンドシェイク。 |
| `query_events` | `console` ログ、未捕捉エラー、失敗したネットワークリクエストを横断検索。フィルター: `kind`、`level`（デフォルト `["error", "warn"]`。全コンソール出力には全レベルを指定）、`context`、`contains`、`since`（`current_build` / `previous_build` / 数値 `seq`）、`limit`（デフォルト 20、最大 100）、`format`（`compact` / `full`）、`clear`。 |
| `inspect_extension` | `manifest`、`storage`（`chrome.storage`）、`dom`（拡張機能ページや content script のレンダリング済み DOM）を検査。 |
| `control_extension` | `reload`、`clear_events`、`open_surface`（popup/options/sidepanel）、`set_storage` を実行し、ブラウザの ACK を待機。 |
| `query_extension_docs` | 公式 Chrome / MDN ドキュメントを `projectCheck`、`mv3Notes`、`firefoxCompatibility` 付きで取得。 |

> 旧ツール名（`get_extension_status`、`get_runtime_errors`、`clear_runtime_errors`、`reload_extension`、`inspect_manifest_and_entries`）も後方互換性のため利用できます。
