---
title: 入口
---

# 入口

入口决定一个扩展里有哪些脚本和页面。Addfox 有两种做法：

- **基于文件**：按目录约定放文件，框架自动发现入口。
- **基于配置**：在 `addfox.config.ts` 里用 `entry` 和 `manifest` 显式声明。

第一次接触入口配置的话，建议按这个顺序读：

- [入口概念](/zh/guide/entry/concept)
- [基于文件的入口](/zh/guide/entry/file-based)
- [基于配置的入口](/zh/guide/entry/config-based)
