#!/usr/bin/env node
import { formatBytes, parseArgs } from "./lib/core.mjs";
import { runChecks } from "./lib/checks.mjs";

const args = parseArgs(process.argv.slice(2));
const result = runChecks(args.root, {
  tier: args.tier,
  self: args.self,
  noGit: args.noGit,
  noDoctor: args.noDoctor,
  staleDays: args.staleDays,
  staleCommits: args.staleCommits,
});
if (args.json) process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
else {
  console.log(`Context health: ${result.ok ? "PASS" : "FAIL"}`);
  console.log(`Repository: ${result.repo}`);
  console.log(`Detected tier: ${result.tier}${result.self_mode ? " (self)" : ""}`);
  if (result.tier === "tier1") {
    console.log(`AGENTS.md: ${result.metrics.agents_lines} lines (${formatBytes(result.metrics.agents_bytes)})`);
    console.log(`STATE.md: ${result.metrics.state_lines} lines (${formatBytes(result.metrics.state_bytes)})`);
  } else {
    console.log(`Documents: ${result.metrics.documents}`);
    console.log(`AI context: ${formatBytes(result.metrics.ai_context_bytes)}`);
    console.log(`Startup packet: ${formatBytes(result.metrics.boot_packet_bytes)}`);
    console.log(`Active plans: ${result.metrics.active_plans}`);
  }
  if (result.metrics.nested_agents > 0) console.log(`Nested AGENTS.md: ${result.metrics.nested_agents}`);
  console.log(`Errors: ${result.metrics.errors}; warnings: ${result.metrics.warnings}`);
  for (const item of result.issues) console.log(`[${item.level.toUpperCase()}] ${item.code}: ${item.message}${item.file ? ` (${item.file})` : ""}`);
}
if (!result.ok || (args.strict && result.metrics.warnings > 0)) process.exitCode = 1;
