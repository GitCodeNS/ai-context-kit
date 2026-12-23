#!/usr/bin/env node
import {
  getDefaultRadarDir, inspectPeerRepo, listRadarReports, runRadarScan,
} from "./lib/radar.mjs";

function printHelp() {
  console.log(`Usage:
  node tools/context/radar.mjs scan [--since-days 30] [--min-stars 30] [--limit 10] [--out <dir>] [--json]
  node tools/context/radar.mjs inspect <owner/repo> [--out <dir>] [--max-chars 4000] [--json]
  node tools/context/radar.mjs list [--out <dir>] [--json]

Environment:
  AICONTEXTKIT_RADAR_DIR  Override default radar output dir (${getDefaultRadarDir()})
  GITHUB_TOKEN / GH_TOKEN Optional token for higher GitHub API rate limits
`);
}

function parsePositiveInt(raw, flag) {
  const num = Number.parseInt(raw, 10);
  if (!Number.isInteger(num) || num <= 0) throw new Error(`Invalid value for ${flag}: '${raw}'`);
  return num;
}

function parseRadarArgs(argv) {
  const command = argv[0];
  const flags = { json: false, help: false };
  const positionals = [];
  for (let i = 1; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--json") flags.json = true;
    else if (token === "--help" || token === "-h") flags.help = true;
    else if (token.startsWith("--")) {
      const key = token.slice(2);
      const next = argv[++i];
      if (next === undefined) throw new Error(`Missing value for --${key}`);
      flags[key] = next;
    } else {
      positionals.push(token);
    }
  }
  return { command, flags, positionals };
}

async function main() {
  const argv = process.argv.slice(2);
  if (!argv.length || argv[0] === "--help" || argv[0] === "-h") {
    printHelp();
    return;
  }
  const { command, flags, positionals } = parseRadarArgs(argv);
  if (flags.help) {
    printHelp();
    return;
  }
  const outDir = flags.out || getDefaultRadarDir();

  if (command === "scan") {
    const result = await runRadarScan({
      outDir,
      sourcesPath: flags.sources,
      sinceDays: flags["since-days"] ? parsePositiveInt(flags["since-days"], "--since-days") : 30,
      minStars: flags["min-stars"] ? parsePositiveInt(flags["min-stars"], "--min-stars") : 30,
      limit: flags.limit ? parsePositiveInt(flags.limit, "--limit") : 10,
    });
    if (flags.json) process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    else {
      console.log(`Radar digest saved: ${result.digestPath}`);
      console.log(`Watchlist: ${result.watchlist.length}; discoveries: ${result.discoveries.length}; warnings: ${result.warnings.length}`);
      for (const w of result.warnings) console.log(`[WARNING] ${w}`);
    }
  } else if (command === "inspect") {
    const slug = positionals[0];
    if (!slug) throw new Error("Usage: radar.mjs inspect <owner/repo>");
    const result = await inspectPeerRepo(slug, {
      outDir,
      maxChars: flags["max-chars"] ? parsePositiveInt(flags["max-chars"], "--max-chars") : 4000,
    });
    if (flags.json) process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    else {
      console.log(`Inspection saved: ${result.reportPath}`);
      console.log(`Top-level entries: ${result.topEntries.length}`);
    }
  } else if (command === "list") {
    const info = listRadarReports({ outDir });
    if (flags.json) process.stdout.write(`${JSON.stringify(info, null, 2)}\n`);
    else {
      console.log(`Radar dir: ${info.outDir}`);
      console.log(`Tracked repositories: ${info.seenCount}`);
      if (!info.reports.length) console.log("No radar reports saved yet.");
      for (const name of info.reports) console.log(`- ${name}`);
    }
  } else {
    throw new Error(`Unknown command: '${command}'. Run with --help for usage.`);
  }
}

main().catch((error) => {
  console.error(`Error: ${error.message}`);
  process.exitCode = 1;
});
