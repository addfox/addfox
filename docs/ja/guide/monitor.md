---
title: 実行時モニター
---

# 実行時モニター

開発モード（`addfox dev`）では、Addfox がすべての拡張機能エントリーに軽量な実行時イベントブリッジを自動注入します。コンソール出力、未捕捉の例外、未処理の Promise 拒否、失敗したネットワークリクエストを収集し、ターミナル、ローカルログファイル、MCP ツールから利用できます。

## 収集されるもの

- **コンテキスト**: `background`、`content`、`popup`、`options`、`sidepanel` などすべてのエントリー
- **コンソール**: `debug`、`log`、`info`、`warn`、`error` の呼び出し
- **エラー**: 未捕捉のスクリプトエラーと `unhandledrejection` イベント（同じエラーの重複報告は 100 ms で重複排除）
- **ネットワーク**: 失敗した `fetch` / `XMLHttpRequest` リクエストと HTTP 4xx/5xx レスポンス

## データの保存先

1. **ターミナル**: 未捕捉エラーは即座に出力されます。`--debug`（または `debug: true`）を指定すると、AI 向けの構造化エラーブロックも出力され、`.addfox/error.md` に書き込まれます。
2. **NDJSON ログファイル**: すべてのイベントは `.addfox/logs.ndjson` に追記されます（5 MB でローテーションし、バックアップを 1 つ保持）。メモリ内バッファは **500 件かつ 1 MB** に制限されます。
3. **CLI と MCP**: `addfox logs` でターミナルからログを検索でき、`addfox dev --mcp` で MCP サーバーを起動すればコーディングエージェントがライブイベントを検索できます。

## ログの検索

```bash
# 最近のログを表示（人間が読みやすい形式）
addfox logs

# スクリプトやエージェント向けの NDJSON（起動バナーなし）
addfox logs --json

# エラーや警告だけでなく、すべてのレベル（debug/log/info/warn/error）を含める
addfox logs --all --limit 100
```

## ローカルセキュリティ

開発時の通信は `127.0.0.1` にのみバインドされます。Addfox はセッションごとにランダムな `sessionToken` を生成して `.addfox/session.json`（POSIX では `0600` 権限）に保存し、制御 WebSocket のハンドシェイクとイベント送信で検証します。Web ページの Origin（`http://` / `https://`）は常に拒否されます。

## Firefox に関する説明

Firefox の拡張機能実行・デバッグの仕組みは Chromium と異なるため（特にバックグラウンドのライフサイクルやデバッグチャネル）、ブラウザ間で挙動が完全に一致しない場合があります。

Firefox で挙動が異なる場合は、ネイティブのデバッグツール（`about:debugging`）と併せて確認してください。

## 注意事項

- 開発モード（`addfox dev`）のみ
- 本番ビルドからは削除される
- イベントデータはローカルに留まり、外部にアップロードされない

## 関連項目

- [`debug`](/ja/config/debug) — 詳細エラーブロックと `.addfox/error.md`
- [MCP サーバー](/ja/guide/ai/mcp) — AI ツールからライブイベントの検索と拡張機能の制御
