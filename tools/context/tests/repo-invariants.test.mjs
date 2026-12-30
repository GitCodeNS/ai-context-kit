import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(TEST_DIR, "..", "..", "..");
const SEMVER_PATTERN = /^\d+\.\d+\.\d+$/;

function readText(relPath) {
  return fs.readFileSync(path.join(REPO_ROOT, ...relPath.split("/")), "utf8").replace(/^\uFEFF/, "");
}

function readJson(relPath) {
  return JSON.parse(readText(relPath));
}

test("core VERSION, package.json, and optional release tag stay aligned with zero runtime dependencies", () => {
  const versionFile = readText("VERSION").trim();
  const pkg = readJson("package.json");

  assert.match(versionFile, SEMVER_PATTERN, `VERSION must be pinned X.Y.Z, got '${versionFile}'`);
  assert.match(pkg.version, SEMVER_PATTERN, `package.json version must be pinned X.Y.Z, got '${pkg.version}'`);
  assert.equal(pkg.version, versionFile, "VERSION and package.json version must match");

  if (process.env.GITHUB_REF_TYPE === "tag" && /^v?\d+\.\d+\.\d+$/.test(process.env.GITHUB_REF_NAME || "")) {
    const tagVersion = process.env.GITHUB_REF_NAME.replace(/^v/, "");
    assert.equal(tagVersion, versionFile, `Release tag ${process.env.GITHUB_REF_NAME} must match VERSION ${versionFile}`);
  }

  // Scheme A (independent plugin versioning): Antigravity plugin version is validated as strict SemVer
  // independently from the core 0.x package version so plugin updates remain monotonic.
  const plugin = readJson("adapters/antigravity/ai-context-workflow/plugin.json");
  assert.match(plugin.version, SEMVER_PATTERN, `plugin.json version must be pinned X.Y.Z, got '${plugin.version}'`);

  const runtimeDeps = pkg.dependencies ? Object.keys(pkg.dependencies) : [];
  const optionalDeps = pkg.optionalDependencies ? Object.keys(pkg.optionalDependencies) : [];
  const peerDeps = pkg.peerDependencies ? Object.keys(pkg.peerDependencies) : [];
  assert.deepEqual(runtimeDeps, [], "AIContextKit must keep zero runtime npm dependencies");
  assert.deepEqual(optionalDeps, [], "AIContextKit must keep zero optional npm dependencies");
  assert.deepEqual(peerDeps, [], "AIContextKit must keep zero peer npm dependencies");
});

test("core protocol invariants survive across PROTOCOL, plugin rules, and portable skills", () => {
  const canaries = [
    {
      file: "PROTOCOL.md",
      checks: [
        /≤\s*100\s*lines/,
        /≤\s*80\s*lines/,
        /Tier 1/,
        /Tier 2/,
        /overwrite/i,
      ],
    },
    {
      file: "adapters/antigravity/ai-context-workflow/rules/AGENTS.md",
      checks: [
        /≤\s*100\s*行/,
        /≤\s*80\s*行/,
        /覆写/,
        /模式 A/,
        /明确同意/,
      ],
    },
    {
      file: "skills/ai-context-init/SKILL.md",
      checks: [
        /≤\s*100\s*lines/,
        /≤\s*80\s*lines/,
        /Tier 1/,
        /Tier 2/,
        /Overwrite/,
      ],
    },
    {
      file: "skills/ai-context-handoff/SKILL.md",
      checks: [
        /≤\s*80\s*行/,
        /模式 A/,
        /覆写/,
        /明确同意/,
        /CreateConversation/,
      ],
    },
  ];

  for (const { file, checks } of canaries) {
    const content = readText(file);
    for (const pattern of checks) {
      assert.match(content, pattern, `${file} is missing required protocol invariant matching ${pattern}`);
    }
  }
});
