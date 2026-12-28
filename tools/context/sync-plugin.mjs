#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isInsideRoot } from "./lib/core.mjs";
import { syncSkills } from "./sync-skills.mjs";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, "..", "..");
const DEFAULT_SOURCE_PLUGIN = path.join(REPO_ROOT, "adapters", "antigravity", "ai-context-workflow");
const DEFAULT_SOURCE_SKILLS = path.join(REPO_ROOT, "skills");
const DEFAULT_TARGET_PLUGIN = path.join(os.homedir(), ".gemini", "config", "plugins", "ai-context-workflow");

const PLUGIN_FILES = [
  "plugin.json",
  "README.md",
  "hooks.json",
  "rules/AGENTS.md",
  "scripts/context-guard.mjs",
];

function printHelp() {
  console.log(`Usage:
  node tools/context/sync-plugin.mjs [--target <plugin-dir>] [--source <plugin-dir>] [--skills <skills-dir>] [--apply]

Examples:
  node tools/context/sync-plugin.mjs
  node tools/context/sync-plugin.mjs --apply
  node tools/context/sync-plugin.mjs --target ~/.gemini/config/plugins/ai-context-workflow --apply

Syncs the ai-context-workflow Antigravity plugin (manifest, rules, hooks, context-guard script,
and all portable skills/*/SKILL.md) into the target plugin directory.
Never reads or modifies ~/.gemini/config/config.json.
Defaults to dry-run; pass --apply to write files.
`);
}

function parseSyncPluginArgs(argv) {
  const args = {
    sourcePluginDir: DEFAULT_SOURCE_PLUGIN,
    sourceSkillsDir: DEFAULT_SOURCE_SKILLS,
    target: DEFAULT_TARGET_PLUGIN,
    apply: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--target") args.target = path.resolve(argv[++i]);
    else if (token === "--source") args.sourcePluginDir = path.resolve(argv[++i]);
    else if (token === "--skills") args.sourceSkillsDir = path.resolve(argv[++i]);
    else if (token === "--apply") args.apply = true;
    else if (token === "--help" || token === "-h") args.help = true;
    else throw new Error(`Unknown argument: '${token}'`);
  }
  return args;
}

function assertNotSymlinkChain(root, targetPath) {
  let current = root;
  const rel = path.relative(root, targetPath);
  for (const segment of rel.split(path.sep).filter(Boolean)) {
    current = path.join(current, segment);
    if (!fs.existsSync(current)) break;
    if (fs.lstatSync(current).isSymbolicLink()) {
      throw new Error(`Symbolic link or junction is not allowed: ${current}`);
    }
  }
}

export function syncPlugin({
  sourcePluginDir = DEFAULT_SOURCE_PLUGIN,
  sourceSkillsDir = DEFAULT_SOURCE_SKILLS,
  target = DEFAULT_TARGET_PLUGIN,
  apply = false,
} = {}) {
  const resolvedSource = path.resolve(sourcePluginDir);
  if (!fs.existsSync(resolvedSource) || !fs.statSync(resolvedSource).isDirectory()) {
    throw new Error(`Source plugin directory does not exist: ${resolvedSource}`);
  }
  const realSource = fs.realpathSync.native(resolvedSource);

  const resolvedTarget = path.resolve(target);
  if (fs.existsSync(resolvedTarget)) {
    const targetStat = fs.lstatSync(resolvedTarget);
    if (targetStat.isSymbolicLink() || !targetStat.isDirectory()) {
      throw new Error("Target plugin path must be a regular non-linked directory");
    }
  } else if (apply) {
    fs.mkdirSync(resolvedTarget, { recursive: true });
  }
  const realTarget = fs.existsSync(resolvedTarget) ? fs.realpathSync.native(resolvedTarget) : resolvedTarget;

  const actions = [];
  for (const relPath of PLUGIN_FILES) {
    const srcFile = path.join(realSource, ...relPath.split("/"));
    if (!fs.existsSync(srcFile)) {
      throw new Error(`Missing plugin source file: ${relPath}`);
    }
    const srcStat = fs.lstatSync(srcFile);
    if (srcStat.isSymbolicLink() || !srcStat.isFile()) {
      throw new Error(`Plugin source file must be a regular file: ${relPath}`);
    }
    const destFile = path.join(realTarget, ...relPath.split("/"));
    if (!isInsideRoot(realTarget, destFile)) {
      throw new Error(`Destination escapes target plugin root: ${relPath}`);
    }
    if (fs.existsSync(realTarget)) assertNotSymlinkChain(realTarget, destFile);

    const srcContent = fs.readFileSync(srcFile, "utf8");
    let status = "create";
    if (fs.existsSync(destFile)) {
      const existing = fs.readFileSync(destFile, "utf8");
      status = existing === srcContent ? "unchanged" : "update";
    }
    if (apply && status !== "unchanged") {
      fs.mkdirSync(path.dirname(destFile), { recursive: true });
      fs.writeFileSync(destFile, srcContent, "utf8");
    }
    actions.push({ file: relPath, status, destFile });
  }

  const targetSkillsDir = path.join(realTarget, "skills");
  if (fs.existsSync(realTarget)) assertNotSymlinkChain(realTarget, targetSkillsDir);
  const skillsResult = syncSkills({
    source: sourceSkillsDir,
    target: targetSkillsDir,
    apply,
  });
  for (const item of skillsResult.actions) {
    actions.push({ file: `skills/${item.skill}/SKILL.md`, status: item.status, destFile: item.destFile });
  }

  return { source: realSource, target: realTarget, apply, actions };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  try {
    const args = parseSyncPluginArgs(process.argv.slice(2));
    if (args.help) {
      printHelp();
      process.exit(0);
    }
    const result = syncPlugin(args);
    console.log(`Mode: ${result.apply ? "apply" : "dry-run"}`);
    console.log(`Source: ${result.source}`);
    console.log(`Target: ${result.target}`);
    for (const item of result.actions) {
      console.log(`- [${item.status}] ${item.file}`);
    }
    if (!result.apply) {
      console.log("No files changed. Re-run with --apply to update the Antigravity plugin.");
    }
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exitCode = 1;
  }
}
