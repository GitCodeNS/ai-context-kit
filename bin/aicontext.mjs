#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const BIN_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(BIN_DIR, "..");
const TOOLS_DIR = path.join(REPO_ROOT, "tools", "context");

const COMMANDS = {
  check: "check.mjs",
  doctor: "doctor.mjs",
  map: "map.mjs",
  status: "status.mjs",
  init: "init.mjs",
  adopt: "adopt.mjs",
  sync: "sync.mjs",
  index: "index.mjs",
  feedback: "feedback.mjs",
  "sync-skills": "sync-skills.mjs",
  "sync-plugin": "sync-plugin.mjs",
  radar: "radar.mjs",
};

function readVersion() {
  const versionFile = path.join(REPO_ROOT, "VERSION");
  if (fs.existsSync(versionFile)) return fs.readFileSync(versionFile, "utf8").trim();
  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "package.json"), "utf8"));
  return pkg.version;
}

function printHelp() {
  console.log(`AIContextKit CLI v${readVersion()}

Usage:
  aicontext <command> [options]

Commands:
  check         Validate Tier 1 or Tier 2 context health, budgets, links, and drift
  doctor        Verify hot docs for dead file paths, missing commands, and --changed deleted/renamed refs
  map           Read-only stdout export map (heuristic, budget-capped, never writes files)
  status        Compact summary of detected tier and context health
  init          Dry-run planner for Tier 1 (default) or Tier 2 context files
  adopt         Read-only analysis of existing context structures
  sync          Synchronize derived Tier 2 views (CONTEXT_INDEX.md)
  index         Generate or check deterministic Tier 2 CONTEXT_INDEX.md
  feedback      Local-first sanitized feedback inbox and GitHub Issue sync
  sync-skills   Dry-run / apply sync of portable skills into a target directory
  sync-plugin   Dry-run / apply sync of the Antigravity ai-context-workflow plugin
  radar         Discover and inspect peer open-source agent context projects

Examples:
  aicontext check --root . --strict
  aicontext doctor --root . --strict
  aicontext sync-plugin --apply
  aicontext radar scan
  aicontext feedback list
`);
}

const argv = process.argv.slice(2);
const command = argv[0];

if (!command || command === "--help" || command === "-h") {
  printHelp();
  process.exit(0);
}
if (command === "--version" || command === "-v") {
  console.log(readVersion());
  process.exit(0);
}

const scriptName = COMMANDS[command];
if (!scriptName) {
  console.error(`Unknown command: '${command}'. Run 'aicontext --help' for usage.`);
  process.exit(1);
}

const scriptPath = path.join(TOOLS_DIR, scriptName);
try {
  execFileSync(process.execPath, [scriptPath, ...argv.slice(1)], { stdio: "inherit" });
} catch (error) {
  process.exitCode = typeof error?.status === "number" ? error.status : 1;
}
