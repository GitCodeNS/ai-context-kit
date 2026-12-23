#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isInsideRoot } from "./lib/core.mjs";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_SOURCE_SKILLS = path.resolve(SCRIPT_DIR, "..", "..", "skills");

function printHelp() {
  console.log(`Usage:
  node tools/context/sync-skills.mjs --target <skills-dir> [--source <skills-dir>] [--apply]

Examples:
  node tools/context/sync-skills.mjs --target .agents/skills
  node tools/context/sync-skills.mjs --target .agents/skills --apply

Syncs every skills/<name>/SKILL.md from AIContextKit into the target directory.
Defaults to dry-run; pass --apply to write files.
`);
}

function parseSyncArgs(argv) {
  const args = { source: DEFAULT_SOURCE_SKILLS, target: null, apply: false, help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--target") args.target = path.resolve(argv[++i]);
    else if (token === "--source") args.source = path.resolve(argv[++i]);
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

export function syncSkills({ source = DEFAULT_SOURCE_SKILLS, target, apply = false }) {
  if (!target) throw new Error("Missing required option: --target <skills-dir>");
  const resolvedSource = path.resolve(source);
  if (!fs.existsSync(resolvedSource) || !fs.statSync(resolvedSource).isDirectory()) {
    throw new Error(`Source skills directory does not exist: ${resolvedSource}`);
  }
  const realSource = fs.realpathSync.native(resolvedSource);

  const resolvedTarget = path.resolve(target);
  if (fs.existsSync(resolvedTarget)) {
    const targetStat = fs.lstatSync(resolvedTarget);
    if (targetStat.isSymbolicLink() || !targetStat.isDirectory()) {
      throw new Error("Target skills path must be a regular non-linked directory");
    }
  } else if (apply) {
    fs.mkdirSync(resolvedTarget, { recursive: true });
  }
  const realTarget = fs.existsSync(resolvedTarget) ? fs.realpathSync.native(resolvedTarget) : resolvedTarget;

  const entries = fs.readdirSync(realSource, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.isSymbolicLink())
    .sort((a, b) => a.name.localeCompare(b.name));

  const actions = [];
  for (const entry of entries) {
    const srcFile = path.join(realSource, entry.name, "SKILL.md");
    if (!fs.existsSync(srcFile)) continue;
    const srcStat = fs.lstatSync(srcFile);
    if (srcStat.isSymbolicLink() || !srcStat.isFile()) continue;

    const destDir = path.join(realTarget, entry.name);
    const destFile = path.join(destDir, "SKILL.md");
    if (!isInsideRoot(realTarget, destFile)) {
      throw new Error(`Destination escapes target root: ${entry.name}`);
    }
    if (fs.existsSync(realTarget)) assertNotSymlinkChain(realTarget, destFile);

    const srcContent = fs.readFileSync(srcFile, "utf8");
    let status = "create";
    if (fs.existsSync(destFile)) {
      const existing = fs.readFileSync(destFile, "utf8");
      status = existing === srcContent ? "unchanged" : "update";
    }
    if (apply && status !== "unchanged") {
      fs.mkdirSync(destDir, { recursive: true });
      fs.writeFileSync(destFile, srcContent, "utf8");
    }
    actions.push({ skill: entry.name, status, destFile });
  }
  return { source: realSource, target: realTarget, apply, actions };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  try {
    const args = parseSyncArgs(process.argv.slice(2));
    if (args.help || !args.target) {
      printHelp();
      process.exit(args.help ? 0 : 1);
    }
    const result = syncSkills(args);
    console.log(`Mode: ${result.apply ? "apply" : "dry-run"}`);
    console.log(`Source: ${result.source}`);
    console.log(`Target: ${result.target}`);
    for (const item of result.actions) {
      console.log(`- [${item.status}] ${item.skill}/SKILL.md`);
    }
    if (!result.apply) {
      console.log("No files changed. Re-run with --apply to write synced skills.");
    }
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exitCode = 1;
  }
}
