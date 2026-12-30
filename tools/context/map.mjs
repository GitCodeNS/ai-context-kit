#!/usr/bin/env node
import path from "node:path";
import {
  DEFAULT_MAP_MAX_BYTES,
  DEFAULT_MAP_MAX_FILES,
  HARD_MAP_MAX_BYTES,
  HARD_MAP_MAX_FILES,
  buildRepoMap,
  formatRepoMapJson,
  formatRepoMapText,
} from "./lib/map.mjs";

const FORBIDDEN_WRITE_FLAGS = new Set(["--write", "--apply", "--output", "-o"]);

function parsePositiveInt(raw, flag) {
  if (typeof raw !== "string" || !/^\d+$/.test(raw.trim())) {
    throw new Error(`Invalid value for ${flag}: expected a positive integer, got '${raw}'`);
  }
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`Invalid value for ${flag}: expected a positive integer, got '${raw}'`);
  }
  return parsed;
}

function parseMapArgs(argv) {
  const args = {
    root: process.cwd(),
    json: false,
    help: false,
    maxBytes: DEFAULT_MAP_MAX_BYTES,
    maxFiles: DEFAULT_MAP_MAX_FILES,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (FORBIDDEN_WRITE_FLAGS.has(token) || token.startsWith("--output=") || token.startsWith("--write=") || token.startsWith("--apply=")) {
      throw new Error(`Flag '${token}' is not allowed: 'aicontext map' is strictly read-only stdout and never writes files.`);
    }
    if (token === "--help" || token === "-h") args.help = true;
    else if (token === "--json") args.json = true;
    else if (token === "--root") {
      if (i + 1 >= argv.length) throw new Error("Flag '--root' requires a directory path.");
      args.root = path.resolve(argv[++i]);
    }
    else if (token === "--max-bytes") args.maxBytes = parsePositiveInt(argv[++i], "--max-bytes");
    else if (token === "--max-files") args.maxFiles = parsePositiveInt(argv[++i], "--max-files");
    else throw new Error(`Unknown flag '${token}'. Run 'aicontext map --help' for usage.`);
  }
  return args;
}

function printHelp() {
  process.stdout.write(
    `Usage: aicontext map [--root <dir>] [--max-bytes <n>] [--max-files <n>] [--json]\n\n` +
      `Read-only stdout repository export map (heuristic regex scan; never writes files).\n` +
      `Defaults: --max-bytes ${DEFAULT_MAP_MAX_BYTES} (cap ${HARD_MAP_MAX_BYTES}), --max-files ${DEFAULT_MAP_MAX_FILES} (cap ${HARD_MAP_MAX_FILES}).\n`,
  );
}

try {
  const args = parseMapArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
  } else {
    const mapData = buildRepoMap(args.root, {
      maxBytes: args.maxBytes,
      maxFiles: args.maxFiles,
    });
    if (args.json) {
      process.stdout.write(formatRepoMapJson(mapData));
    } else {
      process.stdout.write(formatRepoMapText(mapData).text);
    }
  }
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
