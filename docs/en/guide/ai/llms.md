---
title: llms
name: addfox-llms
description: llms.txt is a high-level project guide for Large Language Models. It defines the core architecture, entry points, and AI conventions for the development process.
---

# llms.txt

`llms.txt` is the context file Addfox generates for AI assistants. It sits in `.addfox/` at the project root and gives an agent the layout of your project before the first question.

## 1. Core Structure

The generated `llms.txt` contains the following standard sections:

### Project Overview

Lists standard metadata such as name, description, version, and framework information.

### Entry Points Index

Lists all identified extension entries (e.g., background, content, popup) and their absolute source file paths.

### AI Context Files Guide

Introduces the purpose of other auxiliary files in the `.addfox/` directory, including `llms.txt` itself, `meta.md`, and `error.md`.

### Quick Decision Guide

Provides a scenario-based reference, telling AI which file to consult for situations like "first time seeing the project," "understanding structure," "build issues," or "runtime errors."

### Framework Conventions

Explains core Addfox conventions, such as standard entry names and the meaning of entry configuration options (html, scriptInject, etc.).

## 2. Skills, `AGENTS.md`, and Local MCP

When an AI coding agent installs or works with Addfox, it should follow three steps automatically:

1. **Install official Addfox skills** so it has MV3, Addfox config, debugging, testing, security, and store-publishing rules:
   ```bash
   npx skills add addfox/skills
   ```
2. **Read `AGENTS.md` + `.addfox/llms.txt`** (every project created by `addfox create` includes a tailored `AGENTS.md`).
3. **Run `addfox dev --mcp`** (`http://127.0.0.1:23334/mcp`) to call `query_extension_docs`, `get_session`, `query_events`, `inspect_extension`, and `control_extension` live.

---

> **Note**: The framework generates this file, and it updates whenever the project config changes. Point the agent at the current version.
