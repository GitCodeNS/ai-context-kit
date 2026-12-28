import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  DEFAULT_HANDOFF_BYTES,
  DEFAULT_HANDOFF_STEPS,
  DEFAULT_WARN_BYTES,
  DEFAULT_WARN_STEPS,
  detectCompactionTrace,
  evaluatePreInvocation,
} from "../../../adapters/antigravity/ai-context-workflow/scripts/context-guard.mjs";
import { syncPlugin } from "../sync-plugin.mjs";

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(TEST_DIR, "..", "..", "..");
const GUARD_SCRIPT = path.join(
  REPO_ROOT,
  "adapters",
  "antigravity",
  "ai-context-workflow",
  "scripts",
  "context-guard.mjs",
);

function makeTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function writeTranscript(filePath, sizeBytes, lines = []) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const content = lines.map((entry) => (typeof entry === "string" ? entry : JSON.stringify(entry))).join("\n");
  const base = content ? `${content}\n` : "";
  const padNeeded = Math.max(0, sizeBytes - Buffer.byteLength(base, "utf8"));
  const padded = padNeeded > 0 ? `${base}${"x".repeat(padNeeded)}` : base;
  fs.writeFileSync(filePath, padded, "utf8");
}

test("context-guard skips invocationNum > 0 and invalid invocationNum", () => {
  const dir = makeTempDir("aick-guard-skip-");
  try {
    const transcriptPath = path.join(dir, "transcript.jsonl");
    writeTranscript(transcriptPath, DEFAULT_HANDOFF_BYTES + 1024);
    assert.deepEqual(
      evaluatePreInvocation({
        conversationId: "conv-1",
        invocationNum: 1,
        initialNumSteps: 200,
        transcriptPath,
        artifactDirectoryPath: dir,
      }),
      {},
    );
    assert.deepEqual(
      evaluatePreInvocation({
        conversationId: "conv-1",
        initialNumSteps: 200,
        transcriptPath,
        artifactDirectoryPath: dir,
      }),
      {},
    );
    assert.deepEqual(evaluatePreInvocation(null), {});
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("context-guard returns {} when below warn thresholds and no compaction event", () => {
  const dir = makeTempDir("aick-guard-ok-");
  try {
    const transcriptPath = path.join(dir, "transcript.jsonl");
    writeTranscript(transcriptPath, 1024, [
      { step_index: 0, type: "USER_INPUT", content: "Please explain /compact and 上下文压缩" },
      { step_index: 1, type: "GENERIC", content: "Discussing compaction trace keywords safely." },
    ]);
    assert.equal(detectCompactionTrace(transcriptPath), false);
    const result = evaluatePreInvocation({
      conversationId: "conv-ok",
      invocationNum: 0,
      initialNumSteps: 12,
      transcriptPath,
      artifactDirectoryPath: dir,
    });
    assert.deepEqual(result, {});
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("context-guard triggers warn on byte or step threshold with empty systemMessage and user_markdown only", () => {
  const dir = makeTempDir("aick-guard-warn-");
  try {
    const transcriptByBytes = path.join(dir, "bytes.jsonl");
    writeTranscript(transcriptByBytes, DEFAULT_WARN_BYTES);
    const byBytes = evaluatePreInvocation({
      conversationId: "conv-warn-bytes",
      invocationNum: 0,
      initialNumSteps: 10,
      transcriptPath: transcriptByBytes,
      artifactDirectoryPath: dir,
    });
    assert.deepEqual(Object.keys(byBytes), ["injectSteps"]);
    assert.equal(byBytes.injectSteps.length, 1);
    assert.equal(byBytes.injectSteps[0].systemMessage.systemMessage, "");
    assert.match(byBytes.injectSteps[0].systemMessage.metadata.user_markdown, /黄线/);
    assert.match(byBytes.injectSteps[0].systemMessage.metadata.user_markdown, /250\.0 KB/);

    const transcriptSmall = path.join(dir, "small.jsonl");
    writeTranscript(transcriptSmall, 200);
    const bySteps = evaluatePreInvocation({
      conversationId: "conv-warn-steps",
      invocationNum: 0,
      initialNumSteps: DEFAULT_WARN_STEPS,
      transcriptPath: transcriptSmall,
      artifactDirectoryPath: dir,
    });
    assert.deepEqual(Object.keys(bySteps), ["injectSteps"]);
    assert.equal(bySteps.injectSteps[0].systemMessage.systemMessage, "");
    assert.match(bySteps.injectSteps[0].systemMessage.metadata.user_markdown, /累计步数 100/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("context-guard triggers handoff on bytes, steps, or structured compaction event with systemMessage + user_markdown", () => {
  const dir = makeTempDir("aick-guard-handoff-");
  try {
    const byBytesPath = path.join(dir, "handoff-bytes.jsonl");
    writeTranscript(byBytesPath, DEFAULT_HANDOFF_BYTES);
    const byBytes = evaluatePreInvocation({
      conversationId: "conv-ho-bytes",
      invocationNum: 0,
      initialNumSteps: 20,
      transcriptPath: byBytesPath,
      artifactDirectoryPath: dir,
    });
    assert.deepEqual(Object.keys(byBytes), ["injectSteps"]);
    assert.match(byBytes.injectSteps[0].systemMessage.metadata.user_markdown, /红线/);
    assert.match(byBytes.injectSteps[0].systemMessage.systemMessage, /模式 A/);
    assert.match(byBytes.injectSteps[0].systemMessage.systemMessage, /ai-context-handoff/);

    const smallPath = path.join(dir, "handoff-small.jsonl");
    writeTranscript(smallPath, 100);
    const bySteps = evaluatePreInvocation({
      conversationId: "conv-ho-steps",
      invocationNum: 0,
      initialNumSteps: DEFAULT_HANDOFF_STEPS,
      transcriptPath: smallPath,
      artifactDirectoryPath: dir,
    });
    assert.match(bySteps.injectSteps[0].systemMessage.metadata.user_markdown, /累计步数 160/);
    assert.ok(bySteps.injectSteps[0].systemMessage.systemMessage.length > 0);

    const compactedPath = path.join(dir, "handoff-compacted.jsonl");
    writeTranscript(compactedPath, 500, [
      { step_index: 0, type: "USER_INPUT", content: "hi" },
      { step_index: 1, type: "CONTEXT_SUMMARY", summary: "compacted earlier turns" },
    ]);
    assert.equal(detectCompactionTrace(compactedPath), true);
    const byCompact = evaluatePreInvocation({
      conversationId: "conv-ho-compact",
      invocationNum: 0,
      initialNumSteps: 5,
      transcriptPath: compactedPath,
      artifactDirectoryPath: dir,
    });
    assert.match(byCompact.injectSteps[0].systemMessage.metadata.user_markdown, /上下文压缩/);
    assert.ok(byCompact.injectSteps[0].systemMessage.systemMessage.length > 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("context-guard deduplicates warn and handoff per conversationId independently", () => {
  const dir = makeTempDir("aick-guard-dedupe-");
  try {
    const warnTranscript = path.join(dir, "warn.jsonl");
    writeTranscript(warnTranscript, DEFAULT_WARN_BYTES + 10);
    const handoffTranscript = path.join(dir, "handoff.jsonl");
    writeTranscript(handoffTranscript, DEFAULT_HANDOFF_BYTES + 10);

    // Warn fires once for conv-a
    const w1 = evaluatePreInvocation({
      conversationId: "conv-a",
      invocationNum: 0,
      initialNumSteps: 5,
      transcriptPath: warnTranscript,
      artifactDirectoryPath: dir,
    });
    assert.ok(w1.injectSteps);
    const w2 = evaluatePreInvocation({
      conversationId: "conv-a",
      invocationNum: 0,
      initialNumSteps: 10,
      transcriptPath: warnTranscript,
      artifactDirectoryPath: dir,
    });
    assert.deepEqual(w2, {});

    // Escalating conv-a to handoff fires once
    const h1 = evaluatePreInvocation({
      conversationId: "conv-a",
      invocationNum: 0,
      initialNumSteps: 10,
      transcriptPath: handoffTranscript,
      artifactDirectoryPath: dir,
    });
    assert.ok(h1.injectSteps);
    assert.ok(h1.injectSteps[0].systemMessage.systemMessage.length > 0);
    const h2 = evaluatePreInvocation({
      conversationId: "conv-a",
      invocationNum: 0,
      initialNumSteps: 20,
      transcriptPath: handoffTranscript,
      artifactDirectoryPath: dir,
    });
    assert.deepEqual(h2, {});

    // Separate conversationId conv-b still triggers normally
    const wb = evaluatePreInvocation({
      conversationId: "conv-b",
      invocationNum: 0,
      initialNumSteps: 5,
      transcriptPath: warnTranscript,
      artifactDirectoryPath: dir,
    });
    assert.ok(wb.injectSteps);

    const statePath = path.join(dir, "scratch", ".context_guard_state.json");
    const state = JSON.parse(fs.readFileSync(statePath, "utf8"));
    assert.equal(state.conversations["conv-a"].warnSent, true);
    assert.equal(state.conversations["conv-a"].handoffSent, true);
    assert.equal(state.conversations["conv-b"].warnSent, true);
    assert.equal(state.conversations["conv-b"].handoffSent, false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("context-guard fails open on missing/corrupt transcript, corrupt state, and invalid stdin JSON", () => {
  const dir = makeTempDir("aick-guard-failopen-");
  try {
    // Missing transcript file
    assert.deepEqual(
      evaluatePreInvocation({
        conversationId: "conv-miss",
        invocationNum: 0,
        initialNumSteps: 5,
        transcriptPath: path.join(dir, "nonexistent.jsonl"),
        artifactDirectoryPath: dir,
      }),
      {},
    );

    // Corrupt transcript lines must not crash or trigger false compaction
    const corruptTranscript = path.join(dir, "corrupt.jsonl");
    fs.writeFileSync(corruptTranscript, "{not valid json\n\n{\"type\":\"USER_INPUT\"}\n", "utf8");
    assert.equal(detectCompactionTrace(corruptTranscript), false);

    // Corrupt state file recovers cleanly
    const scratchDir = path.join(dir, "scratch");
    fs.mkdirSync(scratchDir, { recursive: true });
    fs.writeFileSync(path.join(scratchDir, ".context_guard_state.json"), "{broken-json", "utf8");
    const warnPath = path.join(dir, "warn.jsonl");
    writeTranscript(warnPath, DEFAULT_WARN_BYTES + 1);
    const recovered = evaluatePreInvocation({
      conversationId: "conv-recover",
      invocationNum: 0,
      initialNumSteps: 1,
      transcriptPath: warnPath,
      artifactDirectoryPath: dir,
    });
    assert.ok(recovered.injectSteps);

    // Subprocess CLI fails open with {} and exit code 0 on malformed stdin
    const stdout = execFileSync(process.execPath, [GUARD_SCRIPT], {
      input: "{bad json",
      encoding: "utf8",
    });
    assert.deepEqual(JSON.parse(stdout), {});
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("context-guard supports workspace config and env threshold overrides plus Windows paths with spaces", () => {
  const dir = makeTempDir("aick guard spaces ");
  try {
    const workspace = path.join(dir, "my workspace");
    fs.mkdirSync(path.join(workspace, "ai-context"), { recursive: true });
    fs.writeFileSync(
      path.join(workspace, "ai-context", "context-guard.json"),
      JSON.stringify({ warnSteps: 5, handoffSteps: 10 }),
      "utf8",
    );
    const transcriptPath = path.join(dir, "logs dir", "transcript.jsonl");
    writeTranscript(transcriptPath, 100);

    const warn = evaluatePreInvocation(
      {
        conversationId: "conv-cfg",
        invocationNum: 0,
        initialNumSteps: 5,
        transcriptPath,
        artifactDirectoryPath: path.join(dir, "artifacts dir"),
        workspacePaths: [workspace],
      },
      { env: {} },
    );
    assert.equal(warn.injectSteps[0].systemMessage.systemMessage, "");
    assert.match(warn.injectSteps[0].systemMessage.metadata.user_markdown, /累计步数 5 ≥ 5/);

    const disabled = evaluatePreInvocation(
      {
        conversationId: "conv-disabled",
        invocationNum: 0,
        initialNumSteps: 999,
        transcriptPath,
        artifactDirectoryPath: path.join(dir, "artifacts dir"),
        workspacePaths: [workspace],
      },
      { env: { AI_CONTEXT_GUARD_DISABLED: "true" } },
    );
    assert.deepEqual(disabled, {});

    // Explicit env override takes precedence over workspace config
    const envHandoff = evaluatePreInvocation(
      {
        conversationId: "conv-env",
        invocationNum: 0,
        initialNumSteps: 3,
        transcriptPath,
        artifactDirectoryPath: path.join(dir, "artifacts dir"),
        workspacePaths: [workspace],
      },
      { env: { AI_CONTEXT_GUARD_HANDOFF_STEPS: "3" } },
    );
    assert.match(envHandoff.injectSteps[0].systemMessage.metadata.user_markdown, /累计步数 3 ≥ 3/);
    assert.ok(envHandoff.injectSteps[0].systemMessage.systemMessage.length > 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("syncPlugin supports dry-run and idempotent apply including hooks, script, rules, and all skills", () => {
  const targetDir = makeTempDir("aick-plugin-target-");
  try {
    const dry = syncPlugin({ target: targetDir, apply: false });
    assert.equal(fs.existsSync(path.join(targetDir, "hooks.json")), false);
    assert.ok(dry.actions.some((item) => item.file === "hooks.json" && item.status === "create"));
    assert.ok(dry.actions.some((item) => item.file === "scripts/context-guard.mjs" && item.status === "create"));
    assert.ok(dry.actions.some((item) => item.file === "skills/ai-context-handoff/SKILL.md" && item.status === "create"));

    const applied = syncPlugin({ target: targetDir, apply: true });
    assert.ok(applied.actions.every((item) => item.status === "create"));
    for (const rel of [
      "plugin.json",
      "README.md",
      "hooks.json",
      "rules/AGENTS.md",
      "scripts/context-guard.mjs",
      "skills/ai-context-init/SKILL.md",
      "skills/ai-context-handoff/SKILL.md",
      "skills/ai-context-feedback/SKILL.md",
      "skills/ai-context-radar/SKILL.md",
    ]) {
      assert.equal(fs.existsSync(path.join(targetDir, ...rel.split("/"))), true, `Expected ${rel}`);
    }

    const second = syncPlugin({ target: targetDir, apply: true });
    assert.ok(second.actions.every((item) => item.status === "unchanged"));
  } finally {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
});
