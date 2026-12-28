import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { countLines, detectTier, extractContextReferences, extractMarkdownLinks, isInsideRoot, parseArgs, parseFrontmatter, safePath } from "../lib/core.mjs";

test("parseFrontmatter reads required scalars and related IDs", () => {
  const parsed = parseFrontmatter(`---
context_version: 3
id: TEST-001
type: plan
status: active
authority: canonical
visibility: internal
updated: 2026-12-23
related: [TEST-002]
---
# Test
`);
  assert.equal(parsed.hasFrontmatter, true);
  assert.equal(parsed.data.context_version, 3);
  assert.equal(parsed.data.id, "TEST-001");
  assert.deepEqual(parsed.data.related, ["TEST-002"]);
});

test("reference extraction returns unique context and specification paths", () => {
  assert.deepEqual(extractContextReferences("Read `ai-context/AI_CONTEXT.md` and spec/LIFECYCLE.md."), ["ai-context/AI_CONTEXT.md", "spec/LIFECYCLE.md"]);
});

test("Markdown link extraction ignores external URLs and custom URI schemes while keeping relative targets", () => {
  assert.deepEqual(
    extractMarkdownLinks("[local](../README.md) [web](https://example.com) [conv](conversation://abc) [plugin](customization://ai-context-workflow) [mail](mailto:test@example.com) [hash](#top)"),
    ["../README.md"],
  );
  // Single-letter Windows drive prefixes must NOT be silently ignored as URI schemes
  assert.deepEqual(extractMarkdownLinks("[win](C:/temp/notes.md)"), ["C:/temp/notes.md"]);
});

test("path guard rejects traversal outside project root", () => {
  const root = path.resolve("fixture-root");
  assert.equal(isInsideRoot(root, path.join(root, "ai-context")), true);
  assert.throws(() => safePath(root, "../outside"), /Invalid project-relative path|escapes project root/);
});

test("parseArgs supports tier, self, no-git, and staleness thresholds", () => {
  const parsed = parseArgs(["--tier", "1", "--self", "--no-git", "--stale-days", "14", "--stale-commits", "5"]);
  assert.equal(parsed.tier, "tier1");
  assert.equal(parsed.self, true);
  assert.equal(parsed.noGit, true);
  assert.equal(parsed.staleDays, 14);
  assert.equal(parsed.staleCommits, 5);
  assert.throws(() => parseArgs(["--tier", "9"]), /Invalid value for --tier/);
  assert.throws(() => parseArgs(["--stale-days", "0"]), /Invalid value for --stale-days/);
});

test("countLines ignores trailing newline without undercounting content", () => {
  assert.equal(countLines(""), 0);
  assert.equal(countLines("a\n"), 1);
  assert.equal(countLines("a\nb\r\nc\n"), 3);
});

test("detectTier distinguishes none, tier1, and tier2 projects", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aick-tier-"));
  try {
    assert.equal(detectTier(root), "none");
    fs.writeFileSync(path.join(root, "AGENTS.md"), "# Agents\n", "utf8");
    assert.equal(detectTier(root), "tier1");
    fs.mkdirSync(path.join(root, "ai-context"), { recursive: true });
    fs.writeFileSync(path.join(root, "ai-context", "AI_CONTEXT.md"), "# Boot\n", "utf8");
    assert.equal(detectTier(root), "tier2");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
