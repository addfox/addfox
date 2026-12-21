# CLI

このページでは `addfox` CLI がサポートするコマンドとパラメータをまとめます。

## 基本使用方法

```bash
addfox <command> [options]
```

## package.json での scripts 設定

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

## コマンド

| コマンド | 説明 |
|------|------|
| `dev` | 開発モードを開始（ホットアップデートをサポート）。 |
| `build` | 本番ビルドを実行。 |
| `test` | テストを実行（パラメータは rstest に透過されます）。 |
| `logs` | dev セッションのログを検索（`--json`、`--follow`、`--all`、`--level`、`--context`、`--limit`）。 |
| `mcp init` | ローカル MCP サーバーの `.mcp.json` を生成・更新（起動中は `.addfox/session.json` からポートを読み取り）。 |

> `addfox test` は `rstest.config.*` または `addfox.config` の [`test`](/ja/config/test) フィールドから設定を読み込みます。両方が存在する場合は `rstest.config.*` が優先されます。

## よく使うパラメータ（デフォルト値 + 設定マッピング）

| パラメータ | 組み込みデフォルト | 対応 `addfox.config` フィールド | 説明 |
|------|------------|---------------------------|------|
| `-b, --browser <browser>` | `chromium` | 直接対応するフィールドなし（ターゲットと起動に影響） | ターゲット/起動ブラウザを指定。詳細は以下の[サポートされているブラウザリスト](#サポートされているブラウザリスト)を参照。 |
| `--keep-browser-profile` | `false` | `keepBrowserProfile` | 起動間でブラウザ profile を保持する(デフォルト: 毎回新規 profile を使用)。 |
| `--no-keep-browser-profile` | `false`（現在のコマンドのみ） | `keepBrowserProfile` | 今回の実行では新規ブラウザ profile を使用する。 |
| `-r, --report` | `false` | `report` | Rsdoctor ビルド分析レポートを有効にする。 |
| `--no-open` | `false`（つまりデフォルトで自動で開く） | 直接対応するフィールドなし | ビルドまたは開発時にブラウザを自動で開かない。 |
| `--debug` | `false`（`--mcp` で有効） | `debug` | dev で AI 向けの詳細エラーブロックを出力し、`.addfox/error.md` を書き込む（dev では常に実行時イベントを記録）。 |
| `--mcp` / `--no-mcp` | `false` | [`experiments.mcp`](/ja/config/experiments) | ローカル MCP サーバーを起動します。既定ポートは `23334` です。`debug: false` を設定しない限り詳細なエラーを出力します。 |
| `--mcp-port <port>` | `23334` | [`experiments.mcp.port`](/ja/config/experiments) | ローカル MCP サーバーのポート。`--mcp` を含意する。 |
| `--cdp` / `--no-cdp` | `--mcp` で有効 | [`experiments.cdp`](/ja/config/experiments) | Addfox が起動した Chromium 用に `19222` からローカルデバッグポートを探します。Firefox は RDP を使います。 |
| `--cdp-port <port>` | `19222` | [`experiments.cdp.port`](/ja/config/experiments) | 優先するローカル CDP ポート（競合時は自動繰り上げ）。`--cdp` を含意する。 |
| `--headless` / `--no-headless` | `false` | [`experiments.headless`](/ja/config/experiments) | Chromium または Firefox をヘッドレスで起動します。`--no-open` で起動を省略します。 |
| `--help` | - | - | ヘルプを表示。 |
| `--version` | - | - | バージョン番号を表示。 |

> `-c, --cache` と `--no-cache` は `--keep-browser-profile` / `--no-keep-browser-profile` の非推奨（deprecated）エイリアスです。引き続き使用できますが、ターミナルに非推奨の警告が表示されます。

## サポートされているブラウザリスト

`-b, --browser` パラメータは以下のブラウザをサポートしています：

| ブラウザ | 説明 |
|--------|------|
| `chromium` | Chromium（デフォルト） |
| `chrome` | Google Chrome |
| `edge` | Microsoft Edge |
| `brave` | Brave Browser |
| `vivaldi` | Vivaldi |
| `opera` | Opera |
| `santa` | Santa Browser |
| `arc` | Arc Browser |
| `yandex` | Yandex Browser |
| `browseros` | BrowserOS |
| `custom` | カスタムブラウザ（設定で `browser.custom` を指定する必要がある） |
| `firefox` | Mozilla Firefox |

## 例

```bash
# Chromium 開発モード
addfox dev -b chromium

# Firefox 開発 + 詳細エラーブロックと .addfox/error.md
addfox dev -b firefox --debug

# ローカル MCP サーバー、CDP エンドポイント、ヘッドレス Chromium で開発
addfox dev --mcp --headless

# dev セッションログを読む（通常の `addfox dev` でも利用可能）
addfox logs --json --limit 50

# ローカル MCP サーバーの .mcp.json を生成・更新
addfox mcp init

# 本番ビルド
addfox build -b chrome

# ビルドするがブラウザを自動で開かない
addfox build -b chrome --no-open

# ビルド分析レポートを生成
addfox build -r
```

## エントリーパスと HTML テンプレート

`entry` に渡すパスは、**スクリプト**（`.ts/.tsx/.js/.jsx`）でも **HTML テンプレート**（`.html`）でもかまいません。

- **スクリプトパス**：そのスクリプトをビルドのエントリーとして扱い、HTML が必要なエントリーにはページを自動生成します。
- **HTML パス**：`popup/index.html` のように書けますが、実際のエントリースクリプトをフレームワークに伝える必要があります。方法は 2 つです。
  - HTML の `<script type="module">` タグに `data-addfox-entry` を付ける
  - HTML の隣に同名スクリプト（`index.ts` / `index.tsx`）を置き、フレームワークに解決させる

例は [設定ベースのエントリー](/ja/guide/entry/config-based) にあります。

## 説明

- `--debug` は主に `dev` モードで作用します。
- dev セッションは `.addfox/session.json`（ローカル制御フレームを認証するランダムな `sessionToken` を含む）と `.addfox/logs.ndjson`（5 MB ローテーション）を書き込みます。
- 対話ショートカット（`r` でリロード、`o` で再オープン）は TTY でのみ有効です。非 TTY/CI 環境ではスキップされるため、stdin の EOF で dev サーバーが終了することはありません。
- デフォルトでは毎回新規 profile で起動します。ログイン状態などを保持したい場合は `--keep-browser-profile` を使うか、設定ファイルで `keepBrowserProfile: true` を指定してください（`browser.<name>.keepBrowserProfile` でブラウザごとに上書きも可能です）。
- `-b/--browser` は個別の config フィールドがなく、コマンドレベルの選択です。

## ターミナル出力とローディング表示

dev の初回コンパイル、本番ビルド、ブラウザ起動の間、Addfox はターミナルにローディング表示を出します。TTY でない環境、CI 環境（`CI=true`）、詳細ログが有効なときは自動でオフになります。

```bash
ADDFOX_VERBOSE=1 addfox dev
ADDFOX_VERBOSE=1 addfox build
```
