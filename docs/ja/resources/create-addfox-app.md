---
title: create-addfox-app
---

# create-addfox-app

いくつかの質問に答えるだけで、Addfox ベースのブラウザ拡張プロジェクトを生成する対話型スキャフォールドです。

## 使い方

`addfox` のサブコマンドとして実行します：

```bash
addfox create [project-name]
# または
npx addfox@latest create [project-name]
```

従来のパッケージ名でも実行できます：

```bash
npx create-addfox-app [project-name]
# または
pnpm create addfox-app [project-name]
```

## 流れ

1. フレームワークを選択：`vanilla`、`vue`、`react`、`preact`、`svelte`、`solid`
2. 言語を選択：**TypeScript** または **JavaScript**
3. パッケージマネージャーを選択：`pnpm`、`npm`、`yarn`、`bun`
4. 含めるエントリーを選択（複数選択可）
5. Addfox skills をインストールするかどうか

プロジェクトはカレントディレクトリ、または指定したディレクトリに生成されます。

## 出力

生成されたプロジェクトには次が含まれます。

- 最小構成の manifest とエントリー自動検出を設定した `addfox.config.ts`（または `.js`）
- 選択したフレームワークとエントリーに合わせたスキャフォールド
- 既定では manifest にエントリーパスを直接書き込まない

## テンプレート

テンプレートはパッケージ内の `templates/` に同梱されています（例：`template-vanilla-ts`、`template-react-ts`）。選んだフォルダはリモートからダウンロードせず、そのまま新しいプロジェクトにコピーされます。テンプレートの `addfox.config` は保持され、CLI が手を入れるのは Less / Sass などスタイルエンジンを選んだときの Rsbuild プラグインのマージだけです。
