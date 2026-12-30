#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const DEFAULT_WARN_BYTES = 256000; // 250 KB
export const DEFAULT_WARN_STEPS = 100;
export const DEFAULT_HANDOFF_BYTES = 460800; // 450 KB
export const DEFAULT_HANDOFF_STEPS = 160;
export const DEFAULT_DETECT_COMPACTION = true;

const MAX_STATE_ENTRIES = 200;
const FULL_SCAN_MAX_BYTES = 2 * 1024 * 1024; // 2 MiB
const TAIL_SCAN_BYTES = 512 * 1024; // 512 KiB
const MAX_STDIN_BYTES = 1024 * 1024; // 1 MiB
const DEFAULT_STDIN_TIMEOUT_MS = 1000;
const COMPACTION_EVENT_PATTERN = /(?:compact|compaction|summariz|context_summary|conversation_summary|checkpoint_summary|truncate_history|context_trim)/i;

function parsePositiveInt(value, fallback) {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) return value;
  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    const parsed = Number.parseInt(value.trim(), 10);
    if (Number.isInteger(parsed) && parsed > 0) return parsed;
  }
  return fallback;
}

function parseBoolean(value, fallback) {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "true" || normalized === "1" || normalized === "yes") return true;
    if (normalized === "false" || normalized === "0" || normalized === "no") return false;
  }
  return fallback;
}

function readJsonFileSafe(filePath) {
  try {
    if (!filePath || !fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, "utf8").replace(/^\uFEFF/, "");
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function resolveConfig(payload = {}, options = {}) {
  const env = options.env || process.env;
  const config = {
    enabled: true,
    warnBytes: DEFAULT_WARN_BYTES,
    warnSteps: DEFAULT_WARN_STEPS,
    handoffBytes: DEFAULT_HANDOFF_BYTES,
    handoffSteps: DEFAULT_HANDOFF_STEPS,
    detectCompaction: DEFAULT_DETECT_COMPACTION,
  };

  // Layer 2: optional JSON config file (env override or workspace ai-context/context-guard.json)
  let configPath = null;
  if (typeof env.AI_CONTEXT_GUARD_CONFIG === "string" && env.AI_CONTEXT_GUARD_CONFIG.trim()) {
    configPath = env.AI_CONTEXT_GUARD_CONFIG.trim();
  } else if (Array.isArray(payload.workspacePaths) && typeof payload.workspacePaths[0] === "string" && payload.workspacePaths[0].trim()) {
    configPath = path.join(payload.workspacePaths[0], "ai-context", "context-guard.json");
  }
  const fileConfig = readJsonFileSafe(configPath);
  if (fileConfig) {
    config.enabled = parseBoolean(fileConfig.enabled, config.enabled);
    config.warnBytes = parsePositiveInt(fileConfig.warnBytes, config.warnBytes);
    config.warnSteps = parsePositiveInt(fileConfig.warnSteps, config.warnSteps);
    config.handoffBytes = parsePositiveInt(fileConfig.handoffBytes, config.handoffBytes);
    config.handoffSteps = parsePositiveInt(fileConfig.handoffSteps, config.handoffSteps);
    config.detectCompaction = parseBoolean(fileConfig.detectCompaction, config.detectCompaction);
  }

  // Layer 3: environment variables
  if (parseBoolean(env.AI_CONTEXT_GUARD_DISABLED, false)) {
    config.enabled = false;
  }
  config.warnBytes = parsePositiveInt(env.AI_CONTEXT_GUARD_WARN_BYTES, config.warnBytes);
  config.warnSteps = parsePositiveInt(env.AI_CONTEXT_GUARD_WARN_STEPS, config.warnSteps);
  config.handoffBytes = parsePositiveInt(env.AI_CONTEXT_GUARD_HANDOFF_BYTES, config.handoffBytes);
  config.handoffSteps = parsePositiveInt(env.AI_CONTEXT_GUARD_HANDOFF_STEPS, config.handoffSteps);
  config.detectCompaction = parseBoolean(env.AI_CONTEXT_GUARD_DETECT_COMPACTION, config.detectCompaction);

  // Layer 4: explicit options override (for unit tests)
  if (options.config && typeof options.config === "object") {
    if (options.config.enabled !== undefined) config.enabled = parseBoolean(options.config.enabled, config.enabled);
    if (options.config.warnBytes !== undefined) config.warnBytes = parsePositiveInt(options.config.warnBytes, config.warnBytes);
    if (options.config.warnSteps !== undefined) config.warnSteps = parsePositiveInt(options.config.warnSteps, config.warnSteps);
    if (options.config.handoffBytes !== undefined) config.handoffBytes = parsePositiveInt(options.config.handoffBytes, config.handoffBytes);
    if (options.config.handoffSteps !== undefined) config.handoffSteps = parsePositiveInt(options.config.handoffSteps, config.handoffSteps);
    if (options.config.detectCompaction !== undefined) {
      config.detectCompaction = parseBoolean(options.config.detectCompaction, config.detectCompaction);
    }
  }

  // Keep threshold ordering sane if only one side was overridden
  if (config.warnBytes > config.handoffBytes) config.warnBytes = config.handoffBytes;
  if (config.warnSteps > config.handoffSteps) config.warnSteps = config.handoffSteps;

  return config;
}

function entryHasCompactionMarker(entry) {
  if (!entry || typeof entry !== "object" || Array.isArray(entry)) return false;
  const typeFields = [entry.type, entry.step_type, entry.event_type];
  for (const field of typeFields) {
    if (typeof field === "string" && COMPACTION_EVENT_PATTERN.test(field)) return true;
  }
  if (entry.compacted === true || entry.isCompaction === true || entry.is_compaction === true) {
    return true;
  }
  if (Boolean(entry.compaction) || Boolean(entry.contextSummary) || Boolean(entry.context_summary)) {
    return true;
  }
  return false;
}

export function detectCompactionTrace(transcriptPath) {
  if (typeof transcriptPath !== "string" || !transcriptPath.trim()) return false;
  let fd = null;
  try {
    const stat = fs.statSync(transcriptPath);
    if (!stat.isFile() || stat.size === 0) return false;
    fd = fs.openSync(transcriptPath, "r");
    let text;
    if (stat.size <= FULL_SCAN_MAX_BYTES) {
      const buf = Buffer.alloc(stat.size);
      const read = fs.readSync(fd, buf, 0, stat.size, 0);
      text = buf.subarray(0, read).toString("utf8");
    } else {
      const startOffset = stat.size - TAIL_SCAN_BYTES;
      const buf = Buffer.alloc(TAIL_SCAN_BYTES);
      const read = fs.readSync(fd, buf, 0, TAIL_SCAN_BYTES, startOffset);
      text = buf.subarray(0, read).toString("utf8");
      // Drop the first partial line when scanning from a tail offset
      const firstNewline = text.indexOf("\n");
      text = firstNewline >= 0 ? text.slice(firstNewline + 1) : "";
    }
    const lines = text.split(/\r?\n/);
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line[0] !== "{") continue;
      let entry;
      try {
        entry = JSON.parse(line);
      } catch {
        continue;
      }
      if (entryHasCompactionMarker(entry)) return true;
    }
    return false;
  } catch {
    return false;
  } finally {
    if (fd !== null) {
      try {
        fs.closeSync(fd);
      } catch {
        // ignore close errors
      }
    }
  }
}

function getTranscriptBytes(transcriptPath) {
  if (typeof transcriptPath !== "string" || !transcriptPath.trim()) return 0;
  try {
    const stat = fs.statSync(transcriptPath);
    return stat.isFile() && Number.isFinite(stat.size) && stat.size > 0 ? stat.size : 0;
  } catch {
    return 0;
  }
}

function getStateFilePath(artifactDirectoryPath) {
  if (typeof artifactDirectoryPath !== "string" || !artifactDirectoryPath.trim()) return null;
  return path.join(artifactDirectoryPath, "scratch", ".context_guard_state.json");
}

function readState(stateFilePath) {
  const empty = { conversations: {} };
  if (!stateFilePath) return empty;
  const parsed = readJsonFileSafe(stateFilePath);
  if (!parsed || typeof parsed.conversations !== "object" || Array.isArray(parsed.conversations)) {
    return empty;
  }
  return { conversations: { ...parsed.conversations } };
}

function isSymlinkPath(targetPath) {
  try {
    return fs.lstatSync(targetPath).isSymbolicLink();
  } catch (error) {
    if (error && error.code === "ENOENT") return false;
    return true;
  }
}

function writeState(stateFilePath, state) {
  if (!stateFilePath) return;
  let tmpPath = null;
  let tmpCreated = false;
  try {
    const stateDir = path.dirname(stateFilePath);
    const artifactDir = path.dirname(stateDir);
    if (isSymlinkPath(artifactDir) || isSymlinkPath(stateDir) || isSymlinkPath(stateFilePath)) {
      return;
    }
    const entries = Object.entries(state.conversations);
    if (entries.length > MAX_STATE_ENTRIES) {
      entries.sort((a, b) => String(a[1]?.lastUpdated || "").localeCompare(String(b[1]?.lastUpdated || "")));
      state.conversations = Object.fromEntries(entries.slice(entries.length - MAX_STATE_ENTRIES));
    }
    fs.mkdirSync(stateDir, { recursive: true });
    const artifactStat = fs.lstatSync(artifactDir);
    const dirStat = fs.lstatSync(stateDir);
    if (
      artifactStat.isSymbolicLink() || !artifactStat.isDirectory() ||
      dirStat.isSymbolicLink() || !dirStat.isDirectory()
    ) {
      return;
    }
    try {
      const targetStat = fs.lstatSync(stateFilePath);
      if (targetStat.isSymbolicLink() || !targetStat.isFile()) return;
    } catch (error) {
      if (!error || error.code !== "ENOENT") return;
    }
    const nonce = Math.random().toString(36).slice(2, 8);
    tmpPath = `${stateFilePath}.${process.pid}.${nonce}.tmp`;
    fs.writeFileSync(tmpPath, `${JSON.stringify(state, null, 2)}\n`, { encoding: "utf8", flag: "wx" });
    tmpCreated = true;
    fs.renameSync(tmpPath, stateFilePath);
    tmpCreated = false;
  } catch {
    // fail-open: never block conversation on state write error
  } finally {
    if (tmpCreated && tmpPath) {
      try {
        fs.unlinkSync(tmpPath);
      } catch {
        // ignore temp cleanup errors
      }
    }
  }
}

function formatKb(bytes) {
  return (bytes / 1024).toFixed(1);
}

function buildWarnResult({ transcriptBytes, steps, config }) {
  const reasons = [];
  if (transcriptBytes >= config.warnBytes) {
    reasons.push(`记录体积 ${formatKb(transcriptBytes)} KB ≥ ${formatKb(config.warnBytes)} KB`);
  }
  if (steps >= config.warnSteps) {
    reasons.push(`累计步数 ${steps} ≥ ${config.warnSteps}`);
  }
  const userMarkdown = [
    `> **上下文负载预警（黄线）**：当前窗口${reasons.join("、")}。`,
    "> 建议在完成当前里程碑后准备交接，或随时说“帮我交接 / 开个接力新窗口”。",
  ].join("\n");

  return {
    injectSteps: [
      {
        systemMessage: {
          systemMessage: "",
          metadata: {
            user_markdown: userMarkdown,
          },
        },
      },
    ],
  };
}

function buildHandoffResult({ transcriptBytes, steps, compacted, config }) {
  const reasons = [];
  if (transcriptBytes >= config.handoffBytes) {
    reasons.push(`记录体积 ${formatKb(transcriptBytes)} KB ≥ ${formatKb(config.handoffBytes)} KB`);
  }
  if (steps >= config.handoffSteps) {
    reasons.push(`累计步数 ${steps} ≥ ${config.handoffSteps}`);
  }
  if (compacted) {
    reasons.push("检测到已触发过上下文压缩/摘要事件");
  }
  const reasonText = reasons.join("、");

  const userMarkdown = [
    `> **上下文交接红线（建议切换新窗口）**：当前窗口${reasonText}。`,
    "> 已通知模型按「**模式 A（稳妥半自动）**」在本轮收尾时同步项目状态并生成精简接力指令；仅在你同意后才会代开新窗口。",
  ].join("\n");

  const systemMessage = [
    `[AI Context Guard - Handoff Threshold Reached] 当前对话窗口已达红线交接阈值（${reasonText}）。`,
    "请严格按「模式 A（稳妥半自动）」在本轮收尾时执行：",
    "1. 不要在任务做到一半时硬中断，先完成当前这一轮/里程碑并保持代码与测试干净；",
    "2. 若当前工作区存在 ai-context/STATE.md（Tier 1）或 ai-context/AI_CONTEXT.md 与 ai-context/plans/active/（Tier 2），先核对真实事实覆写同步，并运行项目上下文校验命令确保零警告；",
    "3. 在回复末尾明确提醒用户：“当前窗口上下文已达交接阈值，建议切换新窗口”；",
    "4. 附上一份精简的一键复制交接指令（仅含最新已完成基线、当前待办、关键限制与校验结果，无需重复粘贴接力规则）；",
    "5. 主动询问用户：“需要我直接帮你用 Antigravity 在当前项目开好新窗口并把交接指令发进去吗？”——只有用户明确同意后，才激活 ai-context-handoff 技能调用 ConversationService/CreateConversation 代开新窗口。",
  ].join("\n");

  return {
    injectSteps: [
      {
        systemMessage: {
          systemMessage,
          metadata: {
            user_markdown: userMarkdown,
          },
        },
      },
    ],
  };
}

export function evaluatePreInvocation(payload, options = {}) {
  try {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) return {};
    if (payload.invocationNum !== 0) return {};

    const config = resolveConfig(payload, options);
    if (!config.enabled) return {};

    const transcriptBytes = getTranscriptBytes(payload.transcriptPath);
    const steps = Number.isFinite(payload.initialNumSteps) && payload.initialNumSteps > 0
      ? Math.floor(payload.initialNumSteps)
      : 0;

    let hitHandoff = transcriptBytes >= config.handoffBytes || steps >= config.handoffSteps;
    let compacted = false;
    if (!hitHandoff && config.detectCompaction) {
      compacted = detectCompactionTrace(payload.transcriptPath);
      if (compacted) hitHandoff = true;
    }

    const hitWarn = !hitHandoff && (transcriptBytes >= config.warnBytes || steps >= config.warnSteps);
    if (!hitHandoff && !hitWarn) return {};

    const conversationId = typeof payload.conversationId === "string" && payload.conversationId.trim()
      ? payload.conversationId.trim()
      : "default";
    const stateFilePath = getStateFilePath(payload.artifactDirectoryPath);
    const state = readState(stateFilePath);
    const prev = state.conversations[conversationId] && typeof state.conversations[conversationId] === "object"
      ? state.conversations[conversationId]
      : { warnSent: false, handoffSent: false };

    const nowIso = new Date().toISOString();
    if (hitHandoff) {
      if (prev.handoffSent) return {};
      state.conversations[conversationId] = { warnSent: true, handoffSent: true, lastUpdated: nowIso };
      writeState(stateFilePath, state);
      return buildHandoffResult({ transcriptBytes, steps, compacted, config });
    }

    if (prev.warnSent || prev.handoffSent) return {};
    state.conversations[conversationId] = { warnSent: true, handoffSent: Boolean(prev.handoffSent), lastUpdated: nowIso };
    writeState(stateFilePath, state);
    return buildWarnResult({ transcriptBytes, steps, config });
  } catch {
    return {};
  }
}

function readStdinWithTimeout(timeoutMs) {
  return new Promise((resolve) => {
    const chunks = [];
    let totalBytes = 0;
    let settled = false;
    const finish = (timedOut, overflowed = false) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      process.stdin.pause();
      if (timedOut || overflowed) {
        try {
          process.stdin.destroy();
        } catch {
          // ignore destroy errors
        }
      }
      resolve({
        raw: overflowed ? "" : Buffer.concat(chunks).toString("utf8"),
        timedOut,
      });
    };
    const timer = setTimeout(() => finish(true), timeoutMs);
    process.stdin.on("data", (chunk) => {
      if (settled) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), "utf8");
      totalBytes += buf.length;
      if (totalBytes > MAX_STDIN_BYTES) {
        finish(false, true);
        return;
      }
      chunks.push(buf);
    });
    process.stdin.on("end", () => finish(false));
    process.stdin.on("error", () => finish(false));
    process.stdin.resume();
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  try {
    const timeoutMs = parsePositiveInt(process.env.AI_CONTEXT_GUARD_STDIN_TIMEOUT_MS, DEFAULT_STDIN_TIMEOUT_MS);
    const { raw, timedOut } = await readStdinWithTimeout(timeoutMs);
    const trimmed = raw.replace(/^\uFEFF/, "").trim();
    if (!trimmed) {
      process.stdout.write("{}\n");
      process.exit(0);
    }
    let payload;
    try {
      payload = JSON.parse(trimmed);
    } catch {
      process.stdout.write("{}\n");
      process.exit(0);
    }
    const result = evaluatePreInvocation(payload);
    process.stdout.write(`${JSON.stringify(result)}\n`);
    if (timedOut) process.exit(0);
  } catch {
    process.stdout.write("{}\n");
    process.exit(0);
  }
}
