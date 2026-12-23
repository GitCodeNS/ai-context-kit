import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  addFeedbackItem, listFeedbackItems, markFeedbackItem,
  scanFeedbackSafety, syncFeedbackItems, validateRepo,
} from "../lib/feedback.mjs";
import { syncSkills } from "../sync-skills.mjs";

function makeTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

test("scanFeedbackSafety blocks secrets without echoing values and warns on local paths and private IPs", () => {
  const secretToken = "sk-abcdefghijklmnopqrstuvwxyz123456";
  const secretScan = scanFeedbackSafety(`leak: ${secretToken}`);
  assert.equal(secretScan.ok, false);
  assert.ok(secretScan.errors.some((item) => item.code === "secret-api-key"));
  assert.equal(JSON.stringify(secretScan).includes(secretToken), false);

  const pathScan = scanFeedbackSafety("Saw issue in C:\\Users\\alice\\project\\app.js and /home/alice/repo/a.js with 192.168.1.10");
  assert.equal(pathScan.ok, true);
  assert.ok(pathScan.warnings.some((item) => item.code === "local-path-windows"));
  assert.ok(pathScan.warnings.some((item) => item.code === "local-path-posix"));
  assert.ok(pathScan.warnings.some((item) => item.code === "private-ip"));
});

test("validateRepo accepts owner/repo and rejects malformed values", () => {
  assert.equal(validateRepo("GitCodeNS/ai-context-kit"), "GitCodeNS/ai-context-kit");
  assert.throws(() => validateRepo("not-a-repo"), /Invalid GitHub repository slug/);
  assert.throws(() => validateRepo("owner/repo; rm -rf /"), /Invalid GitHub repository slug/);
});

test("addFeedbackItem writes sanitized items to isolated inbox, avoids collisions, and blocks secrets", () => {
  const inboxDir = makeTempDir("aick-inbox-");
  try {
    const first = addFeedbackItem({
      inboxDir,
      created: "2026-12-23",
      title: "Pure ASCII Windows cmd scripts",
      tier: "both",
      target: "domain",
      symptom: "cmd.exe fails on non-ASCII comments",
      cause: "UTF-8 BOM breaks cmd parsing",
      proposal: "Add pure ASCII note to domain guide",
    });
    const second = addFeedbackItem({
      inboxDir,
      created: "2026-12-23",
      title: "Pure ASCII Windows cmd scripts",
      tier: "tier1",
      target: "template",
      symptom: "Same slug collision test",
      cause: "Two notes on the same day",
      proposal: "Suffix filename cleanly",
    });
    assert.equal(first.filename, "2026-12-23-pure-ascii-windows-cmd-scripts.md");
    assert.equal(second.filename, "2026-12-23-pure-ascii-windows-cmd-scripts-2.md");
    assert.equal(fs.existsSync(first.filePath), true);
    assert.equal(fs.existsSync(second.filePath), true);

    assert.throws(() => addFeedbackItem({
      inboxDir,
      title: "Bad token",
      symptom: "ghp_1234567890abcdefghij123456",
      cause: "accident",
      proposal: "none",
    }), /safety scan/);
  } finally {
    fs.rmSync(inboxDir, { recursive: true, force: true });
  }
});

test("syncFeedbackItems handles dry-run, online success, offline retention, and path warnings", () => {
  const inboxDir = makeTempDir("aick-sync-inbox-");
  try {
    const clean = addFeedbackItem({
      inboxDir,
      created: "2026-12-23",
      title: "Clean lesson",
      tier: "tier1",
      target: "protocol",
      symptom: "State grows over time",
      cause: "Appended diaries instead of overwriting",
      proposal: "Highlight overwrite rule",
    });
    const withPath = addFeedbackItem({
      inboxDir,
      created: "2026-12-23",
      title: "Path warning lesson",
      tier: "both",
      target: "tooling",
      symptom: "Hardcoded path D:\\Items\\PrivateApp\\index.js failed",
      cause: "Forgot to sanitize local path",
      proposal: "Warn before publishing",
    });

    const dry = syncFeedbackItems({ inboxDir, apply: false });
    assert.equal(dry.total, 2);
    assert.equal(dry.results.find((r) => r.filename === clean.filename).action, "would-sync");
    assert.equal(dry.results.find((r) => r.filename === withPath.filename).action, "would-block-warning");

    // Simulate offline failure: nothing is lost, synced stays false
    const offline = syncFeedbackItems({
      inboxDir,
      apply: true,
      allowPaths: false,
      publishIssue: () => {
        throw new Error("network unreachable");
      },
    });
    assert.equal(offline.results.find((r) => r.filename === clean.filename).action, "offline-kept");
    assert.equal(listFeedbackItems({ inboxDir }).length, 2);

    // Simulate online publish success for clean item while path item remains blocked unless allowed
    const online = syncFeedbackItems({
      inboxDir,
      apply: true,
      allowPaths: false,
      publishIssue: ({ title }) => `https://github.com/GitCodeNS/ai-context-kit/issues/42?t=${encodeURIComponent(title)}`,
    });
    const cleanRes = online.results.find((r) => r.filename === clean.filename);
    assert.equal(cleanRes.action, "synced");
    assert.match(cleanRes.issue_url, /^https:\/\/github\.com\/GitCodeNS\/ai-context-kit\/issues\/42/);
    assert.equal(online.results.find((r) => r.filename === withPath.filename).action, "blocked-warning");

    // Mark integrated and verify active list excludes integrated+synced items
    markFeedbackItem({ inboxDir, filename: clean.filename, status: "integrated" });
    const active = listFeedbackItems({ inboxDir });
    assert.equal(active.length, 1);
    assert.equal(active[0].filename, withPath.filename);
    assert.equal(listFeedbackItems({ inboxDir, includeAll: true }).length, 2);
  } finally {
    fs.rmSync(inboxDir, { recursive: true, force: true });
  }
});

test("markFeedbackItem rejects path traversal outside inbox", () => {
  const inboxDir = makeTempDir("aick-mark-");
  try {
    assert.throws(() => markFeedbackItem({ inboxDir, filename: "../outside.md", status: "dismissed" }), /Invalid feedback filename/);
  } finally {
    fs.rmSync(inboxDir, { recursive: true, force: true });
  }
});

test("syncSkills supports dry-run and applies both portable skills to target directory", () => {
  const targetDir = makeTempDir("aick-skills-target-");
  try {
    const dry = syncSkills({ target: targetDir, apply: false });
    const names = dry.actions.map((item) => item.skill);
    assert.ok(names.includes("ai-context-init"));
    assert.ok(names.includes("ai-context-feedback"));
    assert.equal(fs.existsSync(path.join(targetDir, "ai-context-init", "SKILL.md")), false);

    const applied = syncSkills({ target: targetDir, apply: true });
    assert.ok(applied.actions.every((item) => item.status === "create"));
    assert.equal(fs.existsSync(path.join(targetDir, "ai-context-init", "SKILL.md")), true);
    assert.equal(fs.existsSync(path.join(targetDir, "ai-context-feedback", "SKILL.md")), true);

    const second = syncSkills({ target: targetDir, apply: true });
    assert.ok(second.actions.every((item) => item.status === "unchanged"));
  } finally {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
});
