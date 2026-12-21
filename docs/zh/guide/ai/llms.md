---
title: llms
name: addfox-llms
description: llms.txt 是为大型语言模型提供的高层项目指南。它定义了项目的核心架构、入口点以及 AI 在开发过程中应遵循的约定。
---

# llms.txt

`llms.txt` 是 Addfox 给 AI 助手准备的上下文文件，位于项目根目录的 `.addfox/` 下，让 AI 在对话一开始就知道这个项目长什么样。

## 1. 核心结构

生成的 `llms.txt` 包含以下标准区块：

### 项目概览

列出项目的基本元数据，如名称、描述、版本以及所使用的框架信息。

### 入口点索引

列出所有已识别的扩展入口（如 background, content, popup 等）及其对应的源文件绝对路径。

### AI 辅助文件指南

介绍 `.addfox/` 目录下其他辅助文件的用途，包括 `llms.txt` 本身、`meta.md` 和 `error.md`。

### 决策辅助表

提供一个场景化的查阅指南，告诉 AI 在面对"初次接触项目"、"理解结构"、"构建问题"、"运行时错误"等不同情况时应查阅哪个文件。

### 框架约定

解释 Addfox 的核心约定，如标准入口名称（popup, background 等）以及入口配置项（html, scriptInject 等）的含义。

## 2. 官方 Skills、`AGENTS.md` 与本地 MCP

当 AI 编程 Agent 安装或使用 Addfox 时，应同步完成以下三步：

1. **安装官方 Addfox Skills**，获取完整的 MV3、配置、调试、测试、安全与商店审核规范：
   ```bash
   npx skills add addfox/skills
   ```
2. **阅读项目根目录 `AGENTS.md` 与 `.addfox/llms.txt`**（通过 `addfox create` 创建的项目会自动生成专属 `AGENTS.md`）。
3. **启动 `addfox dev --mcp`**（`http://127.0.0.1:23334/mcp`），实时调用 `query_extension_docs`、`get_session`、`query_events`、`inspect_extension` 与 `control_extension`。

---

> **注意**：这个文件由框架自动生成，项目配置（如 `addfox.config.ts`）一变它就会跟着更新。让 AI 读最新版本即可。
