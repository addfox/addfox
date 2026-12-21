---
name: addfox-skills
description: Addfox 公式 Skills の使い方。インストールコマンド、スキル一覧、リポジトリ構成をまとめています。
---

# Skills

Addfox でブラウザ拡張を作るときに使える Skills をまとめたリポジトリです。移行、ベストプラクティス、機能実装、デバッグ、テスト、パフォーマンス、セキュリティ、ストア公開をカバーしています。

## インストール

`addfox create` で作成したプロジェクトには `AGENTS.md` と `.mcp.json` が最初から設定されています。既存のプロジェクトでは、プロジェクトのルートで `addfox mcp init` を実行してローカル MCP サーバーの `.mcp.json` を生成・更新できます：

```bash
addfox mcp init
```

GitHub から公式スキルライブラリ全体をインストールするには：

```bash
# すべての skills をインストール
npx skills add addfox/skills

# 必要なものだけインストール
npx skills add addfox/skills --skill migrate-to-addfox
npx skills add addfox/skills --skill addfox-debugging

# 先に一覧を確認
npx skills add addfox/skills --list
```

GitHub の URL を直接指定してもかまいません：

```bash
npx skills add https://github.com/addfox/skills
```

## スキル一覧

| Skill | 用途 |
|-------|------|
| **migrate-to-addfox** | 既存プロジェクトを WXT、Plasmo、Extension.js、またはフレームワークなしの構成から Addfox へ移行します。 |
| **addfox-best-practices** | Addfox プロジェクトの書き方の約束事：エントリー、設定、manifest、権限、クロスブラウザ、フレームワークとスタイル、メッセージ通信。 |
| **extension-functions-best-practices** | 拡張機能の実装方法：動画、音声、画像、ダウンロード、AI、翻訳、パスワード管理、Web3 など。 |
| **convert-web-pages-to-browser-extensions** | 既存の Web ページを拡張のエントリーページに変換します。popup、options、sidepanel、devtools、newtab、独自エントリーに対応。 |
| **addfox-debugging** | ビルド時と実行時の問題を調査します。ターミナル出力、`.addfox/error.md`、`.addfox/meta.md` から原因をたどります。 |
| **addfox-testing** | テストの進め方：ユニットテストと E2E テストの使い分けと設定。 |
| **addfox-performance-and-bundle** | ビルド速度、HMR の遅延、バンドルサイズ、実行時のコストを最適化します（Rsbuild 2.3+、`newCache`、Rsdoctor）。 |
| **addfox-security-hardening** | セキュリティ強化：CSP、`web_accessible_resources`、content script の分離、postMessage の検証、環境変数のスコープ。 |
| **addfox-store-publishing** | ストア公開の準備と確認：Chrome Web Store、Edge Add-ons、Firefox AMO の権限、プライバシー開示、MV3 ポリシー、パッケージング。 |

## リポジトリ構成

```tree
skills/
├── migrate-to-addfox/
│   ├── SKILL.md
│   └── references/
├── addfox-best-practices/
│   ├── SKILL.md
│   ├── reference.md
│   └── rules/
├── extension-functions-best-practices/
│   ├── SKILL.md
│   ├── reference.md
│   └── rules/
├── convert-web-pages-to-browser-extensions/
│   ├── SKILL.md
│   ├── reference.md
│   └── examples.md
├── addfox-debugging/
│   ├── SKILL.md
│   └── reference.md
├── addfox-testing/
│   ├── SKILL.md
│   └── reference.md
├── addfox-performance-and-bundle/
│   └── SKILL.md
├── addfox-security-hardening/
│   └── SKILL.md
└── addfox-store-publishing/
    └── SKILL.md
```

## 補足

- `skills` CLI でインストールすると、Skills はプロジェクトのスキルディレクトリ（`.cursor/skills/` や `.agents/skills/` など）にコピーされます。
- まず全部入れてから、チームで使うものだけ残す運用でも構いません。
