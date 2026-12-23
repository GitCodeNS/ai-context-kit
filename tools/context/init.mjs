#!/usr/bin/env node
import { parseArgs, pathExistsSafe, resolveProjectRoot } from "./lib/core.mjs";

const args = parseArgs(process.argv.slice(2));
const root = resolveProjectRoot(args.root);
const targetTier = args.tier || "tier1";
const proposed = targetTier === "tier2"
  ? [
      "AGENTS.md",
      "ai-context/AI_CONTEXT.md",
      "ai-context/CONTEXT_BUDGET.md",
      "ai-context/maps/RETRIEVAL_INDEX.md",
      "ai-context/plans/active/current-plan.md",
      "ai-context/plans/archived",
      "ai-context/decisions",
    ]
  : [
      "AGENTS.md",
      "ai-context/STATE.md",
      "ai-context/DECISIONS.md",
    ];
const existing = proposed.filter((item) => pathExistsSafe(root, item));
console.log(`Mode: ${args.apply ? "apply" : "dry-run"}`);
console.log(`Tier: ${targetTier}`);
console.log(`Project root: ${root}`);
console.log(`Existing protected paths: ${existing.length ? existing.join(", ") : "none"}`);
console.log("Proposed paths:");
for (const item of proposed) console.log(`- ${item}${existing.includes(item) ? " (preserve)" : " (create)"}`);
if (!args.apply) {
  console.log("No files changed. Review templates/ or skills/ai-context-init/SKILL.md to create the files.");
} else {
  throw new Error("Automatic apply is intentionally disabled; create the reviewed files with your normal project file-editing workflow");
}
