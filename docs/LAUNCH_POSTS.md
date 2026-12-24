# Launch Kit & Repo Metadata (`v0.4.0`)

Ready-to-paste copy for GitHub metadata, release notes, and developer communities.

## 1. GitHub Repository Metadata

- **Description**:
  `Two-tier, anti-rot context protocol & dead-path doctor for AGENTS.md, Claude Code, Codex, and Cursor (zero runtime deps).`
- **Topics**:
  `agents-md`, `ai-coding-agents`, `context-engineering`, `claude-code`, `cursor`, `codex`, `memory-bank`, `developer-tools`

After running `gh auth login -h github.com`, you can apply all metadata + create the `v0.4.0` release in one go:

```powershell
gh repo edit GitCodeNS/ai-context-kit `
  --description "Two-tier, anti-rot context protocol & dead-path doctor for AGENTS.md, Claude Code, Codex, and Cursor (zero runtime deps)." `
  --add-topic agents-md,ai-coding-agents,context-engineering,claude-code,cursor,codex,memory-bank,developer-tools

gh release create v0.4.0 `
  --repo GitCodeNS/ai-context-kit `
  --title "v0.4.0 — Semantic Doctor, Unified CLI & Peer Radar" `
  --notes-file CHANGELOG.md
```

*(Or edit Description/Topics from the repository's GitHub gear icon.)*

---

## 2. 中文社区复盘帖草稿（V2EX / 掘金 / 即刻 / Linux.do）

**标题**：
用了几个月 AGENTS.md / Memory Bank 全腐烂了，我干脆把规范砍到 2 个文件，写了个零依赖工具专抓死路径和过期命令

**正文**：
前几个月在一个真实项目里重度用 AI Coding Agent，上了一整套多目录上下文协议（7 字段 YAML frontmatter、多个子目录、手动跑同步脚本）。结果跑了几个月暴露出一个非常真实的痛点：**维护摩擦太高，人和 AI 都会绕开仪式感，最后出现“双轨漂移”**——自称 canonical 的旧计划过期几个月没人管，真正最新的路线图却被随手塞进目录变成野文件，反而误导新会话的 AI。

这周我把开源工具 `AIContextKit` 重构成 **v0.4.0（Context Protocol v3）**，核心思路就 3 句话：

1. **两档制（默认只留 2 个无 frontmatter 的文件）**
   - 根目录 `AGENTS.md`（≤ 100 行）：只写硬约束、环境暗坑、真实命令和入口指针（不抄目录树，不写流水账）。
   - `ai-context/STATE.md`（≤ 80 行）：**覆写式更新**，只留当前基线、下一步、已知限制。
   - 只有源码 > ~100 文件 / 跨月多线并行时，才建议升 Tier 2。
2. **零依赖语义防腐烂体检（`doctor`）**
   - 接到 `npm test` / CI 里，自动扫描 `AGENTS.md`、嵌套子包 `packages/*/AGENTS.md`、`STATE.md` 里引用的 `npm run <script>`、`node <script>` 和反引号文件路径。重构删了文件但文档还指着旧路径？直接报错拦下。
3. **两个自带进化闭环**
   - `ai-context-feedback`：在任意项目踩到上下文坑，脱敏后先落本机收件箱，联网时提 GitHub Issue（绝不污染业务库或直推 `main`）。
   - `ai-context-radar`：每周 GitHub Action 巡检同类开源项目，清洗 README 防 Prompt Injection，按“减法 / 防腐烂 / 零依赖 / 许可证”四维择优评估。

仓库（MIT，零外部依赖）：https://github.com/GitCodeNS/ai-context-kit

如果你也在用 `AGENTS.md` / `CLAUDE.md` / Cursor Rules / Memory Bank，欢迎来试试 `node bin/aicontext.mjs doctor --strict`，也欢迎拍砖你觉得哪些检查最有价值。

---

## 3. English Post Draft (Show HN / Reddit `r/ClaudeAI` / `r/Cursor`)

**Title**:
Show HN: AIContextKit – Stop AGENTS.md from rotting (two-tier protocol + zero-dep dead-path doctor)

**Body**:
After running a heavy multi-file context protocol for months on a real project, both humans and AI agents bypassed the ceremony and caused dual-track drift: "canonical" plans went stale while untracked roadmaps piled up beside them, actively misleading fresh sessions.

So I trimmed AIContextKit down to v0.4.0 around one rule: **only record what cannot be read from live code, manifests, or Git history in seconds.**

What's inside (MIT, zero runtime deps, Node 20+):
- **Two-tier split**: Tier 1 covers ~90% of repos with just `AGENTS.md` (≤ 100 lines) and an overwrite-in-place `ai-context/STATE.md` (≤ 80 lines) — zero YAML frontmatter. Tier 2 is opt-in for large multi-stream repos.
- **Semantic anti-rot `doctor`**: catches stale `npm run <script>` commands, missing `node <script>` targets, and deleted/renamed file paths referenced in `AGENTS.md` and nested monorepo `packages/*/AGENTS.md`.
- **Anti-drift `check`**: flags unmanaged wild files in `plans/active/`, secret patterns, line/byte budgets, and Git commit lag.
- **Portable Skills**: `ai-context-init`, `ai-context-feedback` (local-first sanitized inbox → GitHub Issues), and `ai-context-radar` (weekly peer scan with prompt-injection sanitization).

Repo: https://github.com/GitCodeNS/ai-context-kit

Curious what checks people actually find worth enforcing in CI for `AGENTS.md` / `CLAUDE.md`.
