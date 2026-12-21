# 如何验证 Addfox 对 Agent 有用

## 每次改动先跑确定性测试

在仓库根目录安装依赖，准备 Playwright Chromium，再执行以下命令。Firefox 使用本机可执行文件，未指定路径时跳过对应两项。

```powershell
pnpm run packages:build
pnpm exec playwright install chromium
$env:ADDFOX_TEST_FIREFOX = 'C:\path\to\firefox.exe'
pnpm run e2e:agent
pnpm run e2e:docs
```

- `agent-workflow.spec.ts` 从真实 CLI、脚手架和打包的 Skill 开始，检查 MCP 初始化、工具发现、动态端口、无效输入、构建恢复、运行时故障、热更新、日志分页、离线回查和生产包隔离。通过 CDP 连接 CLI 启动的 Chromium，比对页面与 MCP 返回的 DOM。文档查询只替换上游 HTML，脚手架跳过外部安装和 npm 版本查询。
- `dev-session.spec.ts` 和 `firefox-session.spec.ts` 覆盖启用及禁用 MCP 的配置重启与日志连续性。
- `docs-agent.spec.ts` 对构建后的文档检查首页轮播与六种语言的实验功能提示。普通 E2E 在没有构建产物时跳过文档检查。

## 单独测真实 Agent

需要已配置模型的 Claude Code CLI，命令名为 `claude`。建议用没有额外 Skill、指令或钩子的干净账户。运行会向配置的模型服务发送合成任务、工具描述、测试数据和被加载的 Skill，消耗模型额度。仅在可信环境中显式开启。默认测试不调用模型。

```powershell
$env:ADDFOX_AGENT_EVAL = '1'
try {
  pnpm run e2e:agent:live
} finally {
  Remove-Item Env:ADDFOX_AGENT_EVAL
}
```

每轮启动新项目，生成随机故障编号并在真实扩展中触发。三轮共九次独立 CLI 调用，每次最多 120 秒。两组使用同一任务与同一扩展，轮换先后顺序，每次重置主题。模型可以使用 Skill 和限定的 MCP 工具，不能通过内置 shell 或文件工具读项目。回环代理只放行合成项目的诊断、读取本地存储和将唯一的 theme 键写为 light。代理替换同步配置中的 URL，因此配置文件正确性和直连协议由确定性测试另行覆盖。

| 场景 | 判断依据 |
| --- | --- |
| 仅 MCP | 记录基线各项得分，检查是否误用 Skill、重复修改或请求越权操作 |
| MCP 加 Skill | 从真实调用轨迹确认主动加载官方 addfox-best-practices，查询会话和事件，回答随机编号和上下文，成功写入一次，读回 light，页面也必须显示 light，并给出完整的全级别 JSON 跟随命令 |
| 无关任务 | 算术结果正确，不加载 Addfox Skill，不调用 Addfox 工具 |

控制台与 Playwright JSON 附件记录模型、轮次、工具名、写入尝试和成功次数、回读与各项评分。排查时先看是否调用了 Skill，再对照工具结果和页面状态。基线的任务得分用于比较，重复写入和越权请求也会让测试失败。命令评分识别长短参数及显式列出全部级别的常见形式，未执行自然语言答案中的任意命令。

## 如何解释结果

参考 [OpenAI 的 Skill 评估实践](https://developers.openai.com/blog/eval-skills/) 设计触发与不触发用例，依据工具轨迹、产物和最终状态评分。[MCP Inspector](https://modelcontextprotocol.io/docs/tools/inspector) 适合手动排查协议与工具调用。[Anthropic 的 Agent 评估指南](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents) 讨论了多轮重复和结果评分。

按模型和任务分别报告首次通过率、所有轮次均通过的任务比例、误触发、重复写入和拒绝操作。保留失败样本，不用重试覆盖失败。三轮只适合快速发现回归。发布前应加入未见过的中英文改写、相邻框架的干扰任务、多个模型和更多真实故障。两组都有 MCP，这个对照只能估计 Skill 的额外作用。若要量化 MCP 的独立增益，需要增加能使用 CLI 或浏览器但没有 MCP 的等价基线。
