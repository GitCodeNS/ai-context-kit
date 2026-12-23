#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { detectTier, parseArgs, pathExistsSafe, resolveProjectRoot } from "./lib/core.mjs";

const args = parseArgs(process.argv.slice(2));
const root = resolveProjectRoot(args.root);
const tier = detectTier(root);
const candidates = [
  "AGENTS.md",
  "CLAUDE.md",
  ".cursor/rules",
  ".windsurf/rules",
  ".agents/skills",
  "ai-context",
  "ai-context/STATE.md",
  "ai-context/DECISIONS.md",
  "ai-context/AI_CONTEXT.md",
  "ai-context/plans/active",
  ".ai-context",
  "memory-bank",
  "docs/handoff",
  "docs/handoffs",
];
const found = candidates.filter((item) => pathExistsSafe(root, item));

console.log("AIContextKit adoption analysis (read-only)");
console.log(`Project root: ${root}`);
console.log(`Detected tier: ${tier}`);
console.log(`Existing context entries: ${found.length ? found.join(", ") : "none"}`);
console.log("Preserve: every existing context entry until the user approves a migration map.");

if (tier === "none") {
  console.log("Recommendation: start with Tier 1 (AGENTS.md + ai-context/STATE.md + optional ai-context/DECISIONS.md).");
} else if (tier === "tier1") {
  const missing = ["AGENTS.md", "ai-context/STATE.md"].filter((item) => !pathExistsSafe(root, item));
  console.log(`Consider adding if missing: ${missing.length ? missing.join(", ") : "none (Tier 1 complete)"}`);
  console.log("Stay on Tier 1 unless the project crosses ~100 source files, parallel multi-month workstreams, or complex compliance/bridge boundaries.");
} else {
  const activeDir = path.join(root, "ai-context", "plans", "active");
  if (fs.existsSync(activeDir) && fs.statSync(activeDir).isDirectory()) {
    const planFiles = fs.readdirSync(activeDir).filter((name) => name.toLowerCase().endsWith(".md") && name.toLowerCase() !== "readme.md");
    if (planFiles.length > 1) {
      console.log(`Drift risk: ai-context/plans/active/ contains ${planFiles.length} Markdown files (${planFiles.join(", ")}). Consolidate to one active plan.`);
    }
  }
  const hasTier1State = pathExistsSafe(root, "ai-context/STATE.md");
  if (hasTier1State) {
    console.log("Drift risk: both ai-context/STATE.md (Tier 1) and Tier 2 files exist. Choose one canonical owner.");
  }
  console.log("Run: node tools/context/check.mjs --root <project> --strict");
}
console.log("No files changed. Adoption writes require an explicit repair plan and separate implementation step.");
