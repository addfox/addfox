---
title: '@addfox/launcher'
---

# @addfox/launcher

拡張開発向けのブラウザランチャーです。Chromium 系（Chrome、Edge、Brave など）と Gecko 系（Firefox、Zen、LibreWolf など）の両方を扱えます。

## インストール

```bash
npm install @addfox/launcher
```

## CLI での使い方

```bash
npx addfox-launcher <browser> [url] [options]
```

### 対応ブラウザ

- **Chromium 系**：`chrome`、`chromium`、`edge`、`brave`、`vivaldi`、`opera`、`santa`、`arc`、`yandex`、`browseros`、`custom`
- **Gecko 系**：`firefox`、`zen`、`librewolf`、`waterfox`、`floorp`

### オプション

| オプション | 説明 |
|--------|-------------|
| `--binary <path>` | ブラウザの実行ファイルのパス |
| `--extension <path>` | 読み込む拡張のディレクトリ（複数指定可） |
| `--profile <path>` | ユーザー profile / データディレクトリ |
| `--watch <path>` | 変更を監視して再起動するディレクトリ（複数指定可） |
| `--devtools` | DevTools を自動で開く |
| `--remote-debugging-port <port>` | リモートデバッグを有効にする |
| `--args "<flags>"` | 追加のブラウザ引数 |
| `--verbose, -v` | 詳細ログを出力する |
| `--help, -h` | ヘルプを表示する |

### 例

```bash
# 拡張付きで Chrome を起動
npx addfox-launcher chrome --extension ./dist

# ファイル監視付きで Firefox を起動
npx addfox-launcher firefox --extension ./dist --watch ./src --verbose
```

## プログラムから使う

```ts
import { launchBrowser } from "@addfox/launcher";

const browser = await launchBrowser({
  target: "chrome",
  extensionPaths: ["./dist"],
  devtools: true,
});

// あとで終了する
await browser.exit();
```

### サブパスのエクスポート

```ts
// Chromium 系の API
import { launchChromium } from "@addfox/launcher/chromium";

// Gecko 系の API
import { launchGecko, createGeckoProfile, reinstallTemporaryAddonViaRDP } from "@addfox/launcher/gecko";
```
