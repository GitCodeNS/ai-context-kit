#!/usr/bin/env node
import { formatBytes, parseArgs } from "./lib/core.mjs";
import { runChecks } from "./lib/checks.mjs";

const args = parseArgs(process.argv.slice(2));
const result = runChecks(args.root, {
  tier: args.tier,
  self: args.self,
  noGit: args.noGit,
  staleDays: args.staleDays,
  staleCommits: args.staleCommits,
});
console.log(`Context health: ${result.ok ? "PASS" : "FAIL"}`);
console.log(`Detected tier: ${result.tier}${result.self_mode ? " (self)" : ""}`);
if (result.tier === "tier1") {
  console.log(`AGENTS.md: ${result.metrics.agents_lines} lines (${formatBytes(result.metrics.agents_bytes)})`);
  console.log(`STATE.md: ${result.metrics.state_lines} lines (${formatBytes(result.metrics.state_bytes)})`);
} else {
  console.log(`AI context: ${formatBytes(result.metrics.ai_context_bytes)}`);
  console.log(`Startup packet: ${formatBytes(result.metrics.boot_packet_bytes)}`);
  console.log(`Active plans: ${result.metrics.active_plans}`);
}
console.log(`Errors: ${result.metrics.errors}`);
console.log(`Warnings: ${result.metrics.warnings}`);
