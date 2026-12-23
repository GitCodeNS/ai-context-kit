#!/usr/bin/env node
import {
  DEFAULT_REPO, addFeedbackItem, getDefaultInboxDir,
  listFeedbackItems, markFeedbackItem, syncFeedbackItems,
} from "./lib/feedback.mjs";

function printHelp() {
  console.log(`Usage:
  node tools/context/feedback.mjs add --title "<title>" --tier tier1|tier2|both --target protocol|template|skill|domain|tooling --symptom "<text>" --cause "<text>" --proposal "<text>" [--inbox <dir>] [--dry-run]
  node tools/context/feedback.mjs list [--all] [--json] [--inbox <dir>]
  node tools/context/feedback.mjs sync [--apply] [--repo <owner/repo>] [--label <name>] [--allow-paths] [--inbox <dir>]
  node tools/context/feedback.mjs mark <filename> --status integrated|dismissed|pending [--inbox <dir>]

Environment:
  AICONTEXTKIT_INBOX   Override default local inbox (${getDefaultInboxDir()})
  AICONTEXTKIT_REPO    Override default GitHub repo (${DEFAULT_REPO})
`);
}

function parseFeedbackArgs(argv) {
  const command = argv[0];
  const flags = {
    all: false,
    apply: false,
    dryRun: false,
    json: false,
    allowPaths: false,
    help: false,
  };
  const positionals = [];
  for (let i = 1; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--all") flags.all = true;
    else if (token === "--apply") flags.apply = true;
    else if (token === "--dry-run") flags.dryRun = true;
    else if (token === "--json") flags.json = true;
    else if (token === "--allow-paths") flags.allowPaths = true;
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

try {
  const argv = process.argv.slice(2);
  if (!argv.length || argv[0] === "--help" || argv[0] === "-h") {
    printHelp();
    process.exit(0);
  }
  const { command, flags, positionals } = parseFeedbackArgs(argv);
  if (flags.help) {
    printHelp();
    process.exit(0);
  }
  const inboxDir = flags.inbox || getDefaultInboxDir();

  if (command === "add") {
    const result = addFeedbackItem({
      inboxDir,
      title: flags.title,
      tier: flags.tier || "both",
      target: flags.target || "protocol",
      symptom: flags.symptom,
      cause: flags.cause,
      proposal: flags.proposal,
      created: flags.created,
      dryRun: flags.dryRun,
    });
    if (flags.json) {
      process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    } else {
      console.log(`${result.dryRun ? "[DRY-RUN]" : "[SAVED]"} ${result.filePath}`);
      for (const warning of result.safety.warnings) {
        console.log(`[WARNING] ${warning.code}: ${warning.message}`);
      }
      if (!result.dryRun) {
        console.log("Saved to local inbox (synced: false). Run `node tools/context/feedback.mjs sync --apply` when online and ready.");
      }
    }
  } else if (command === "list") {
    const items = listFeedbackItems({ inboxDir, includeAll: flags.all });
    if (flags.json) {
      process.stdout.write(`${JSON.stringify(items.map(({ filename, meta }) => ({ filename, ...meta })), null, 2)}\n`);
    } else if (!items.length) {
      console.log(`No feedback items found in ${inboxDir}`);
    } else {
      for (const item of items) {
        const syncState = item.meta.synced ? "synced" : "unsynced";
        console.log(`- ${item.filename} [${item.meta.status}/${syncState}] (${item.meta.tier}/${item.meta.target}) ${item.meta.title}`);
        if (item.meta.issue_url) console.log(`  ${item.meta.issue_url}`);
      }
    }
  } else if (command === "sync") {
    const result = syncFeedbackItems({
      inboxDir,
      repo: flags.repo,
      label: flags.label,
      apply: flags.apply,
      allowPaths: flags.allowPaths,
    });
    if (flags.json) {
      process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    } else {
      console.log(`Mode: ${result.apply ? "apply" : "dry-run"}`);
      console.log(`Repository: ${result.repo}`);
      console.log(`Pending unsynced items: ${result.total}`);
      for (const entry of result.results) {
        const extra = entry.issue_url ? ` -> ${entry.issue_url}` : (entry.reason ? ` (${entry.reason})` : "");
        console.log(`- [${entry.action}] ${entry.filename}${extra}`);
      }
      if (!result.apply && result.total > 0) {
        console.log("No network requests made. Re-run with --apply when ready to open GitHub issues.");
      }
      if (result.results.some((entry) => entry.action === "offline-kept")) {
        console.log("Some items could not be published right now and remain safely in the local inbox (synced: false). Retry later.");
      }
    }
  } else if (command === "mark") {
    const filename = positionals[0];
    if (!filename) throw new Error("Usage: feedback.mjs mark <filename> --status integrated|dismissed|pending");
    const result = markFeedbackItem({ inboxDir, filename, status: flags.status });
    if (flags.json) process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    else console.log(`[UPDATED] ${result.filename} -> status: ${result.meta.status}`);
  } else {
    throw new Error(`Unknown command: '${command}'. Run with --help for usage.`);
  }
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exitCode = 1;
}
