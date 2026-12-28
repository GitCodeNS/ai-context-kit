---
name: ai-context-handoff
description: Perform Mode A semi-automatic session handoff when a conversation hits the context capacity threshold (after user approval) or whenever the user explicitly asks to hand off / open a relay window. Syncs canonical project state, emits a concise copy-paste handoff prompt, and optionally creates a new Antigravity conversation in the same project.
---

# AI Context Handoff（模式 A 稳妥半自动交接）

在对话窗口上下文达到红线交接阈值（且**已征得用户明确同意**），或用户主动说“帮我交接 / 开个接力新窗口”时执行本流程。

## 阶段一：收尾并同步真实状态

1. **不要在任务做到一半时硬中断**：优先完成当前里程碑，确保代码、测试与工作区处于干净可验证状态。
2. **核对真实事实并覆写状态**：
   - **Tier 1 项目**：覆写更新 `ai-context/STATE.md`（≤ 80 行），仅保留已完成基线、当前待办、关键限制与校验结果；不要追加日期流水。
   - **Tier 2 项目**：覆写更新 `ai-context/AI_CONTEXT.md` 与当前唯一的 `ai-context/plans/active/*.md`（如有新增架构取舍，补一条 `ai-context/decisions/*.md`）。
   - **无上下文目录的项目**：跳过写状态文件，直接在交接指令中总结真实进展即可。
3. **运行项目校验**：若项目有 `ai-context/` 与校验命令（例如 `node bin/aicontext.mjs check --strict` 或 `npm run context:check`），先跑通确认零警告；若项目为 Tier 2 且含派生索引，同时运行 `sync` / `index --check`。

## 阶段二：输出精简接力指令并请求确认

在回复末尾明确提示“**当前窗口上下文已达交接阈值，建议切换新窗口**”，附上一份**精简的一键复制交接指令**（因全局插件规则会自动生效，**不要**再粘贴冗长的接力协议模板）：

```markdown
继续当前项目任务：请先按项目 `AGENTS.md`（与 `ai-context/STATE.md` 或 Tier 2 启动包）恢复上下文，然后接续推进。

- 已完成基线：<1~3 条核实过的事实>
- 当前待办：<1~3 条下一步动作>
- 关键限制：<环境坑、未授权操作如不 commit/push 等>
- 校验状态：<最近一次测试/严格检查结果>
```

随后**明确询问用户**（仅在自动红线触发、用户尚未表态时）：

> 需要我直接帮你用 Antigravity 在当前项目开好新窗口并把交接指令发进去吗？

## 阶段三：创建 Antigravity 接力新窗口（仅用户同意或主动要求时）

当用户明确同意自动开窗，或一开始就说“帮我直接开个接力新窗口”时，调用本地 `ConversationService/CreateConversation`：

- 必传请求头：`Content-Type: application/json`、`Connect-Protocol-Version: 1`、`x-antigravity-csrf-token: $ANTIGRAVITY_CSRF_TOKEN`。
- 必传字段建议：`title`（简洁中文或短英文标题）、`tags: ["handoff"]`、`prompt: [{"text": "<阶段二的精简交接指令>"}]`。
- 若环境变量 `$ANTIGRAVITY_PROJECT_ID` 存在，**务必显式传入 `projectId`**，确保新窗口落在当前项目中。
- 若沙箱拦截本机 localhost HTTP 请求（连接被拒或 HTTP 403），仅对这一条请求使用非沙箱执行。

### Windows PowerShell（UTF-8 字节编码，防中文乱码）

```powershell
$addr = $env:ANTIGRAVITY_LS_ADDRESS
$headers = @{
  "Content-Type" = "application/json; charset=utf-8"
  "Connect-Protocol-Version" = "1"
  "x-antigravity-csrf-token" = $env:ANTIGRAVITY_CSRF_TOKEN
}
$payload = @{
  title = "<简洁接力标题>"
  tags = @("handoff")
  prompt = @(@{ text = "<精简交接指令>" })
}
if ($env:ANTIGRAVITY_PROJECT_ID) {
  $payload.projectId = $env:ANTIGRAVITY_PROJECT_ID
}
$bytes = [System.Text.Encoding]::UTF8.GetBytes(($payload | ConvertTo-Json -Depth 5 -Compress))
$resp = Invoke-RestMethod -Method Post `
  -Uri "http://$addr/product.v1.ConversationService/CreateConversation" `
  -Headers $headers `
  -Body $bytes
$resp.conversation.id
```

### macOS / Linux（`curl`）

```bash
curl -sS -X POST \
  "http://$ANTIGRAVITY_LS_ADDRESS/product.v1.ConversationService/CreateConversation" \
  -H "Content-Type: application/json" \
  -H "Connect-Protocol-Version: 1" \
  -H "x-antigravity-csrf-token: $ANTIGRAVITY_CSRF_TOKEN" \
  -d '{"projectId": "'"$ANTIGRAVITY_PROJECT_ID"'", "title": "<简洁接力标题>", "tags": ["handoff"], "prompt": [{"text": "<精简交接指令>"}]}'
```

*(若 `ANTIGRAVITY_PROJECT_ID` 为空，去掉 JSON 中的 `projectId` 字段。)*

### 返回结果与降级策略

- **创建成功**：向用户返回可点击链接 `[进入接力窗口](conversation://<new-id>)`，并提醒原窗口可安全收尾或归档。
- **非 Antigravity 宿主或无 `ANTIGRAVITY_LS_ADDRESS`**：不要报错中断，保留阶段二的精简一键复制接力指令供用户手动粘贴到新窗口。
