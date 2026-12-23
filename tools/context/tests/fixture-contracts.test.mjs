import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { runChecks } from "../lib/checks.mjs";
import { collectMarkdown, safePath, walkFiles } from "../lib/core.mjs";

function frontmatter(id, type, options = {}) {
  const version = options.version ?? 3;
  return `---
context_version: ${version}
id: ${id}
type: ${type}
status: ${options.status || "active"}
authority: ${options.authority || "canonical"}
visibility: ${options.visibility || "internal"}
updated: ${options.updated || "2026-12-23"}
---

# ${id}
`;
}

function write(root, relativePath, text) {
  const fullPath = path.join(root, ...relativePath.split("/"));
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, text, "utf8");
}

function createValidSelfFixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aick-fixture-"));
  write(root, "AGENTS.md", "# Fixture instructions\n");
  const managed = [
    ["ai-context/AI_CONTEXT.md", "FIX-BOOT", "profile"],
    ["ai-context/CONTEXT_PLAN.md", "FIX-CONTEXT", "policy"],
    ["ai-context/CONTEXT_BUDGET.md", "FIX-BUDGET", "policy"],
    ["ai-context/maps/RETRIEVAL_INDEX.md", "FIX-RETRIEVAL", "map"],
    ["ai-context/maps/SOURCE_OF_TRUTH_MAP.md", "FIX-SOT", "map"],
    ["ai-context/maps/VALIDATION_MAP.md", "FIX-VALIDATION", "map"],
    ["ai-context/plans/active/current-plan.md", "FIX-PLAN", "plan"],
    ["spec/CONTEXT_PROTOCOL.md", "FIX-SPEC", "specification"],
    ["spec/METADATA_SCHEMA.md", "FIX-META", "specification"],
    ["spec/LIFECYCLE.md", "FIX-LIFECYCLE", "specification"],
    ["spec/PRECEDENCE.md", "FIX-PRECEDENCE", "specification"],
    ["spec/PRIVACY_AND_RETENTION.md", "FIX-PRIVACY", "specification"],
    ["spec/RETRIEVAL_RULES.md", "FIX-RETRIEVAL-RULES", "specification"],
  ];
  for (const [relativePath, id, type] of managed) write(root, relativePath, frontmatter(id, type));
  write(root, "examples/tier1-minimal/AGENTS.md", "# Tier 1 Example\n");
  write(root, "examples/tier1-minimal/ai-context/STATE.md", "# State\n");
  write(root, "examples/tier1-minimal/ai-context/DECISIONS.md", "# Decisions\n");
  const examplePaths = [
    "examples/software-repo/ai-context/AI_CONTEXT.md",
    "examples/software-repo/ai-context/CONTEXT_PLAN.md",
    "examples/software-repo/ai-context/CONTEXT_BUDGET.md",
    "examples/software-repo/ai-context/domains/active-domain.md",
    "examples/software-repo/ai-context/maps/RETRIEVAL_INDEX.md",
    "examples/software-repo/ai-context/plans/active/current-plan.md",
    "examples/research-notes/ai-context/AI_CONTEXT.md",
    "examples/research-notes/ai-context/CONTEXT_PLAN.md",
    "examples/research-notes/ai-context/CONTEXT_BUDGET.md",
    "examples/research-notes/ai-context/domains/active-domain.md",
    "examples/research-notes/ai-context/maps/RETRIEVAL_INDEX.md",
    "examples/research-notes/ai-context/research/LITERATURE_MAP.md",
    "examples/research-notes/ai-context/research/SOURCES.md",
    "examples/research-notes/ai-context/research/CLAIMS_AND_EVIDENCE.md",
    "examples/research-notes/ai-context/research/OPEN_QUESTIONS.md",
  ];
  write(root, "examples/software-repo/AGENTS.md", "# Software Repo Example\n");
  examplePaths.forEach((relativePath, index) => write(root, relativePath, frontmatter(`FIX-EX-${index}`, "example", { authority: "reference", visibility: "public" })));
  return root;
}

function createValidTier1Fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aick-t1-"));
  write(root, "AGENTS.md", "# AGENTS.md\n\nTiny app.\n\n## State\n\nSee `ai-context/STATE.md`.\n");
  write(root, "ai-context/STATE.md", "# STATE\n\n- Updated: 2026-12-23\n\n## Next\n\nShip v1.\n");
  return root;
}

function createExternalTier2Fixture(version = 3) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aick-ext-t2-"));
  write(root, "AGENTS.md", "# External Tier 2 App\n");
  write(root, "ai-context/AI_CONTEXT.md", frontmatter("EXT-BOOT", "profile", { version }));
  write(root, "ai-context/CONTEXT_BUDGET.md", frontmatter("EXT-BUDGET", "policy", { version }));
  write(root, "ai-context/maps/RETRIEVAL_INDEX.md", frontmatter("EXT-MAP", "map", { version }));
  write(root, "ai-context/plans/active/current-plan.md", frontmatter("EXT-PLAN", "plan", { version }));
  return root;
}

test("a complete managed self fixture passes strict contract checks", () => {
  const root = createValidSelfFixture();
  try {
    const result = runChecks(root, { noGit: true });
    assert.equal(result.tier, "tier2");
    assert.equal(result.self_mode, true);
    assert.equal(result.metrics.errors, 0);
    assert.equal(result.metrics.warnings, 0);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("tier 1 minimal fixture without frontmatter passes strict checks", () => {
  const root = createValidTier1Fixture();
  try {
    const result = runChecks(root, { noGit: true });
    assert.equal(result.tier, "tier1");
    assert.equal(result.metrics.errors, 0);
    assert.equal(result.metrics.warnings, 0);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("tier 1 enforces line limits on AGENTS.md and STATE.md", () => {
  const root = createValidTier1Fixture();
  try {
    write(root, "AGENTS.md", Array.from({ length: 101 }, (_, i) => `line ${i + 1}`).join("\n"));
    write(root, "ai-context/STATE.md", Array.from({ length: 81 }, (_, i) => `state ${i + 1}`).join("\n"));
    const codes = runChecks(root, { noGit: true }).issues.map((item) => item.code);
    assert.ok(codes.includes("agents-lines"));
    assert.ok(codes.includes("state-lines"));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("external tier 2 project without spec or examples passes and accepts v2 and v3", () => {
  for (const version of [2, 3]) {
    const root = createExternalTier2Fixture(version);
    try {
      const result = runChecks(root, { noGit: true });
      assert.equal(result.tier, "tier2");
      assert.equal(result.self_mode, false);
      assert.equal(result.metrics.errors, 0);
      assert.equal(result.metrics.warnings, 0);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  }
});

test("tier 2 rejects unmanaged wild files and terminal-status plans in plans/active/", () => {
  const root = createExternalTier2Fixture(3);
  try {
    write(root, "ai-context/plans/active/rogue-roadmap.md", "# Rogue roadmap without frontmatter\n");
    write(root, "ai-context/plans/active/current-plan.md", frontmatter("EXT-PLAN", "plan", { status: "completed" }));
    const result = runChecks(root, { noGit: true });
    const codes = result.issues.map((item) => item.code);
    assert.ok(codes.includes("active-plan-unmanaged"));
    assert.ok(codes.includes("active-plan-stale-status"));
    assert.ok(codes.includes("active-plan-count"));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("multiple active plans and oversized bootstrap are rejected", () => {
  const root = createValidSelfFixture();
  try {
    write(root, "ai-context/plans/active/second.md", frontmatter("FIX-PLAN-2", "plan"));
    write(root, "ai-context/AI_CONTEXT.md", `${frontmatter("FIX-BOOT", "profile")}\n${"x".repeat(13 * 1024)}`);
    const codes = runChecks(root, { noGit: true }).issues.map((item) => item.code);
    assert.ok(codes.includes("active-plan-count"));
    assert.ok(codes.includes("ai-context-budget"));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("unresolved example placeholders and credential patterns are rejected without echoing values", () => {
  const root = createValidSelfFixture();
  try {
    write(root, "examples/software-repo/ai-context/AI_CONTEXT.md", `${frontmatter("FIX-EX-0", "example", { authority: "reference", visibility: "public" })}\n<TODO>`);
    write(root, "ai-context/AI_CONTEXT.md", `${frontmatter("FIX-BOOT", "profile")}\ncredential: sk-abcdefghijklmnopqrstuvwxyz123456`);
    const result = runChecks(root, { noGit: true });
    assert.ok(result.issues.some((item) => item.code === "fixture-placeholder"));
    assert.ok(result.issues.some((item) => item.code === "secret-pattern"));
    assert.equal(JSON.stringify(result).includes("abcdefghijklmnopqrstuvwxyz123456"), false);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("invalid references are rejected without probing outside the root", () => {
  const root = createValidSelfFixture();
  try {
    fs.appendFileSync(path.join(root, "ai-context", "AI_CONTEXT.md"), "\nRead `ai-context/../../outside-probe`.\n", "utf8");
    const result = runChecks(root, { noGit: true });
    assert.ok(result.issues.some((item) => item.code === "invalid-reference"));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("discovery enforces a caller-selected file-count limit", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aick-limit-"));
  try {
    write(root, "one.md", "# One\n");
    write(root, "two.md", "# Two\n");
    assert.throws(() => walkFiles(root, { maxFiles: 1 }), /file count exceeds limit/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("discovery bounds total directory entries including directories", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aick-entries-"));
  try {
    fs.mkdirSync(path.join(root, "one"));
    fs.mkdirSync(path.join(root, "two"));
    assert.throws(() => walkFiles(root, { maxEntries: 1 }), /entry count exceeds limit/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("Markdown collection rejects oversized files before reading them", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aick-size-"));
  try {
    const largePath = path.join(root, "large.md");
    fs.writeFileSync(largePath, "x", "utf8");
    fs.truncateSync(largePath, 2 * 1024 * 1024 + 1);
    assert.throws(() => collectMarkdown(root), /per-file limit/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("safePath rejects linked path components when the platform permits links", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aick-link-root-"));
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), "aick-link-outside-"));
  try {
    try {
      fs.symlinkSync(outside, path.join(root, "linked"), process.platform === "win32" ? "junction" : "dir");
    } catch (error) {
      if (["EPERM", "EACCES", "ENOSYS"].includes(error.code)) return t.skip("Platform does not permit link creation");
      throw error;
    }
    assert.throws(() => safePath(root, "linked/output.md"), /Symbolic link|junction/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(outside, { recursive: true, force: true });
  }
});

test("index refuses to replace an unmarked existing file", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aick-index-"));
  const indexScript = fileURLToPath(new URL("../index.mjs", import.meta.url));
  try {
    write(root, "ai-context/maps/CONTEXT_INDEX.md", "# User-owned content\n");
    assert.throws(() => execFileSync(process.execPath, [indexScript, "--root", root], { stdio: "pipe" }), /status 1|Command failed/);
    assert.equal(fs.readFileSync(path.join(root, "ai-context/maps/CONTEXT_INDEX.md"), "utf8"), "# User-owned content\n");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("index rejects an oversized existing generated index before reading it", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aick-index-size-"));
  const indexScript = fileURLToPath(new URL("../index.mjs", import.meta.url));
  try {
    const output = path.join(root, "ai-context/maps/CONTEXT_INDEX.md");
    write(root, "ai-context/maps/CONTEXT_INDEX.md", "<!-- generated by tools/context/index.mjs; do not edit manually -->\n");
    fs.truncateSync(output, 2 * 1024 * 1024 + 1);
    assert.throws(() => execFileSync(process.execPath, [indexScript, "--root", root], { stdio: "pipe" }), /status 1|Command failed/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("index generation derives updated date deterministically from indexed documents", () => {
  const root = createExternalTier2Fixture(3);
  const indexScript = fileURLToPath(new URL("../index.mjs", import.meta.url));
  try {
    write(root, "ai-context/AI_CONTEXT.md", frontmatter("EXT-BOOT", "profile", { updated: "2025-06-15" }));
    write(root, "ai-context/CONTEXT_BUDGET.md", frontmatter("EXT-BUDGET", "policy", { updated: "2025-07-01" }));
    write(root, "ai-context/maps/RETRIEVAL_INDEX.md", frontmatter("EXT-MAP", "map", { updated: "2025-06-01" }));
    write(root, "ai-context/plans/active/current-plan.md", frontmatter("EXT-PLAN", "plan", { updated: "2025-06-20" }));
    write(root, "ai-context/maps/CONTEXT_INDEX.md", "<!-- generated by tools/context/index.mjs; do not edit manually -->\n");
    execFileSync(process.execPath, [indexScript, "--root", root], { stdio: "pipe" });
    const generated = fs.readFileSync(path.join(root, "ai-context/maps/CONTEXT_INDEX.md"), "utf8");
    assert.match(generated, /^updated: 2025-07-01$/m);
    execFileSync(process.execPath, [indexScript, "--root", root, "--check"], { stdio: "pipe" });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("sync executes its installed index implementation rather than project code", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aick-sync-"));
  const syncScript = fileURLToPath(new URL("../sync.mjs", import.meta.url));
  try {
    write(root, "tools/context/index.mjs", "import fs from 'node:fs'; fs.writeFileSync('ATTACKER_CODE_RAN', 'yes');\n");
    write(root, "ai-context/maps/CONTEXT_INDEX.md", "<!-- generated by tools/context/index.mjs; do not edit manually -->\n");
    execFileSync(process.execPath, [syncScript, "--root", root], { cwd: root, stdio: "pipe" });
    assert.equal(fs.existsSync(path.join(root, "ATTACKER_CODE_RAN")), false);
    assert.equal(fs.existsSync(path.join(root, "ai-context/maps/CONTEXT_INDEX.md")), true);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("git staleness warning triggers when state lags code and can be disabled with noGit", () => {
  const root = createValidTier1Fixture();
  const git = (args, dateIso) => execFileSync("git", args, {
    cwd: root,
    stdio: "pipe",
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: "Test",
      GIT_AUTHOR_EMAIL: "test@example.com",
      GIT_COMMITTER_NAME: "Test",
      GIT_COMMITTER_EMAIL: "test@example.com",
      ...(dateIso ? { GIT_AUTHOR_DATE: dateIso, GIT_COMMITTER_DATE: dateIso } : {}),
    },
  });
  try {
    git(["init"]);
    git(["add", "AGENTS.md", "ai-context/STATE.md"]);
    git(["commit", "-m", "chore: initial context"], "2026-10-01T12:00:00Z");
    for (let i = 1; i <= 11; i += 1) {
      write(root, "src/app.js", `export const step = ${i};\n`);
      git(["add", "src/app.js"]);
      const day = String(i).padStart(2, "0");
      git(["commit", "-m", `feat: step ${i}`], `2026-11-${day}T12:00:00Z`);
    }
    write(root, "src/app.js", "export const step = 12;\n");
    git(["add", "src/app.js"]);
    git(["commit", "-m", "feat: step 12"], "2026-11-20T12:00:00Z");

    const withGit = runChecks(root);
    assert.equal(withGit.ok, true);
    assert.ok(withGit.issues.some((item) => item.level === "warning" && item.code === "context-stale"));

    const withoutGit = runChecks(root, { noGit: true });
    assert.equal(withoutGit.issues.some((item) => item.code === "context-stale"), false);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
