# 缓存

Addfox 会在项目下生成 `.addfox/cache` 目录，用来加快开发。

## `.addfox/cache` 里有什么

- **`cache/build/`**：Rspack 持久化构建缓存，基于 Rsbuild 2.3+ 默认开启的 Rspack `experiments.newCache`。默认开启，支持模块、代码生成、source map、loader、压缩等细粒度缓存，落盘不阻塞构建，`addfox.config.*` 改动后会自动失效。通过 [`buildCache`](/zh/config/cache) 配置。
- **`cache/browser-profile/`**：Chromium 的用户数据（profile）目录。默认每次 `addfox dev` 都从全新 profile 启动；只有启用 [`keepBrowserProfile`](/zh/config/cache)（顶层配置、按浏览器覆盖，或 `--keep-browser-profile` 命令行参数）之后，profile 才会在多次运行之间保留。

不同平台和运行模式下，缓存文件的具体内容会有些差别，目的都是避免重复的冷启动。

## 作用

- **重新构建更快**：持久化构建缓存会跳过没改动过的模块。
- **可选地保留 profile**：启用 `keepBrowserProfile` 后，扩展的安装状态、设置和登录会话可以在多次 `addfox dev` 之间保留。

## 什么时候清理缓存

遇到下面这几种情况，可以清掉 `.addfox/cache`：

- 浏览器 profile 行为异常
- 扩展加载状态不一致
- 想用全新环境排查问题

直接删掉这个目录就行，Addfox 下次运行时会自动重建。

## 相关配置

- [`keepBrowserProfile` / `buildCache`](/zh/config/cache)：缓存配置
