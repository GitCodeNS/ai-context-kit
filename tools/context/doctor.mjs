#!/usr/bin/env node
import { parseArgs } from "./lib/core.mjs";
import { runDoctor } from "./lib/doctor.mjs";

const args = parseArgs(process.argv.slice(2));
const result = runDoctor(args.root, {
  forcePaths: args.forcePaths,
  changed: args.changed || args.base !== null,
  base: args.base,
  issueLevel: args.strict ? "error" : "warning",
});
if (args.json) {
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
} else {
  console.log(`Context doctor: ${result.ok ? "PASS" : "ISSUES FOUND"}`);
  console.log(`Repository: ${result.repo}`);
  console.log(`Hot docs checked: ${result.checked_files} (path check: ${result.checked_paths ? "on" : "off"})`);
  if (result.changed) {
    const scope = result.changed.base ? `base=${result.changed.base}` : "HEAD";
    const status = !result.changed.git_available
      ? "skipped (not a Git repository)"
      : result.changed.base_error
        ? `error (${result.changed.base_error})`
        : `${result.changed.deleted_or_renamed} deleted/renamed path(s) (${scope})`;
    console.log(`Changed refs check: ${status}`);
  }
  console.log(`Findings: ${result.issues.length}`);
  for (const item of result.issues) {
    const loc = item.file ? ` (${item.file})` : "";
    console.log(`[${item.level.toUpperCase()}] ${item.code}: ${item.message}${loc}`);
  }
}
if (!result.ok && args.strict) process.exitCode = 1;
