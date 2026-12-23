#!/usr/bin/env node
import { parseArgs } from "./lib/core.mjs";
import { runDoctor } from "./lib/doctor.mjs";

const args = parseArgs(process.argv.slice(2));
const result = runDoctor(args.root, {
  forcePaths: args.forcePaths,
  issueLevel: args.strict ? "error" : "warning",
});
if (args.json) {
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
} else {
  console.log(`Context doctor: ${result.ok ? "PASS" : "ISSUES FOUND"}`);
  console.log(`Repository: ${result.repo}`);
  console.log(`Hot docs checked: ${result.checked_files} (path check: ${result.checked_paths ? "on" : "off"})`);
  console.log(`Findings: ${result.issues.length}`);
  for (const item of result.issues) {
    console.log(`[${item.level.toUpperCase()}] ${item.code}: ${item.message} (${item.file})`);
  }
}
if (!result.ok && args.strict) process.exitCode = 1;
