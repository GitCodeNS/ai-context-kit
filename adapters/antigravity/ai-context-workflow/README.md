# AI Context Workflow

将「两档制工程上下文规范 + 全局窗口容量检测 + 模式 A 半自动交接」固化为单一 Antigravity 全局插件，开关清晰、所有项目与对话窗口开箱即用。

## 包含内容

- **`rules/AGENTS.md`**：全局常驻规则，定义两档制分层、会话启动读取习惯、低摩擦更新时机与模式 A 半自动交接行为。
- **`hooks.json` + `scripts/context-guard.mjs`**：零依赖跨平台 `PreInvocation` 上下文检测 Hook（仅在 `invocationNum === 0` 运行，外层 `hooks.json` 超时 5 秒，脚本内建 stdin EOF 兜底超时与 1 MiB 上限，异常一律 fail-open 返回 `{}`，按 `conversationId` 在 `artifactDirectoryPath/scratch/.context_guard_state.json` 去重）。
- **`skills/ai-context-init/SKILL.md`**：初始化、刷新或评估 Tier 1 → Tier 2 升级。
- **`skills/ai-context-handoff/SKILL.md`**：模式 A 半自动交接流程及调用 `ConversationService/CreateConversation` 代开接力新窗口。
- **`skills/ai-context-feedback/SKILL.md`**：本地优先的经验脱敏收集与 GitHub Issue 同步。
- **`skills/ai-context-radar/SKILL.md`**：同类开源项目雷达扫描与 4 项标准评估。

## 默认阈值与覆盖方式

| 档位 | 默认阈值 | 动作 |
| --- | --- | --- |
| **黄线预警** | `transcript >= 250 KB`（`256000` bytes）或 `initialNumSteps >= 100` | 仅向用户展示 `metadata.user_markdown` 轻提示，`systemMessage` 留空，不打扰模型注意力 |
| **红线交接** | `transcript >= 450 KB`（`460800` bytes）或 `initialNumSteps >= 160` 或检测到结构化压缩/摘要事件 | 同时展示醒目 `metadata.user_markdown` 并向模型注入模式 A 收尾指令 |

可通过工作区可选文件 `ai-context/context-guard.json`（或环境变量 `AI_CONTEXT_GUARD_CONFIG`）及以下环境变量覆盖：

- `AI_CONTEXT_GUARD_DISABLED`（设为 `true`/`1` 临时禁用）
- `AI_CONTEXT_GUARD_WARN_BYTES`、`AI_CONTEXT_GUARD_WARN_STEPS`
- `AI_CONTEXT_GUARD_HANDOFF_BYTES`、`AI_CONTEXT_GUARD_HANDOFF_STEPS`
- `AI_CONTEXT_GUARD_DETECT_COMPACTION`
- `AI_CONTEXT_GUARD_STDIN_TIMEOUT_MS`（默认 `1000` ms，正整数；防止宿主未关闭 stdin EOF 时 Hook 挂起，需小于 `hooks.json` 外层 5 秒超时）

## 管理方式

你可以在 Antigravity 的 **Customizations / Plugins** 页面找到 **AI Context Workflow**（`customization://ai-context-workflow`），随时统一启用、停用或查看全部规则、Hook 与技能。
