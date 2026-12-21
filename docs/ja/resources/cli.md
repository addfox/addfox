---
title: '@addfox/cli'
---

# @addfox/cli

`addfox` の CLI 本体です。引数を解析し、config → entry → Rsbuild の流れを実行して、ターミナル出力を整え、`dev` / `build` で Rsbuild を動かします。

Addfox の上に独自のツールを作るときは、プログラムから呼ぶこともできます。

## インストール

```bash
npm install @addfox/cli
```

## できること

- `process.argv` から `addfox dev | build | test [options]` を解析します
- `addfox.config.ts` を読み込んで解決します
- 拡張のエントリーを検出、または検証します
- 最終的な Rsbuild 設定を組み立てます
- dev サーバーを起動するか、本番ビルドを実行します
- 必要に応じてブラウザを起動し、拡張機能を読み込みます

## コマンド

| コマンド | 説明 |
|---------|-------------|
| `dev` | 開発モードを開始します（ホットリロード対応） |
| `build` | 本番用のビルドを実行します |
| `test` | テストを実行します（引数は rstest にそのまま渡されます） |

> `addfox test` は `rstest.config.*`、または `addfox.config` の [`test`](/ja/config/test) フィールドから設定を読み込みます。両方ある場合は `rstest.config.*` が優先されます。

## 主なオプション

| オプション | 説明 |
|--------|-------------|
| `-b, --browser <browser>` | 対象、または起動するブラウザ |
| `--port <port>` | Rsbuild dev サーバーのポート（dev のみ、既定は `3000`） |
| `--no-open` | ブラウザを自動で開かない |
| `--keep-browser-profile` | 起動のたびにブラウザ profile を引き継ぐ |
| `--no-keep-browser-profile` | この実行では新しい profile を使う |
| `-r, --report` | Rsdoctor のビルドレポートを有効にする |
| `--debug` | デバッグモードを有効にする |

> `-c, --cache` と `--no-cache` は `--keep-browser-profile` / `--no-keep-browser-profile` の廃止予定エイリアスです。動作はしますが、警告が表示されます。

## dev サーバーと HMR

`addfox dev` は **Rsbuild dev サーバー**を `writeToDisk: true` で動かすので、拡張は `.addfox/<outDir>` から読み込めます。ビルド出力が変わると `@addfox/rsbuild-plugin-extension-hmr` が拡張全体を再読み込みするため、ディスクと `chrome-extension://` のどちらから読んでも同じように動きます。

## プログラムからの利用

通常は CLI をそのまま実行すれば足ります。別のツールに組み込む場合は `@addfox/cli` からインポートし、CLI と同じパイプライン関数を呼べます。
