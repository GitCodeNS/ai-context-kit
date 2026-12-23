import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import {
  ALLOWED_CONTEXT_VERSIONS, AUTHORITIES, DEFAULT_STALE_COMMITS, DEFAULT_STALE_DAYS,
  PROTOCOL_CONCEPT_REFS, STATUSES, TERMINAL_PLAN_STATUSES, TYPES, VISIBILITIES,
  collectMarkdown, detectTier, extractContextReferences, extractMarkdownLinks,
  isManagedDocument, isNestedAgentsFile, isProtocolRepo, isSafeRelativePath,
  pathExistsSafe, resolveProjectRoot, slash,
} from "./core.mjs";
import { runDoctor } from "./doctor.mjs";

const TIER2_CORE_REQUIRED_PATHS = [
  "ai-context/AI_CONTEXT.md",
  "ai-context/CONTEXT_BUDGET.md",
  "ai-context/maps/RETRIEVAL_INDEX.md",
];

const SELF_REQUIRED_PATHS = [
  "AGENTS.md",
  "ai-context/CONTEXT_PLAN.md",
  "ai-context/maps/SOURCE_OF_TRUTH_MAP.md",
  "ai-context/maps/VALIDATION_MAP.md",
  "ai-context/plans/active/current-plan.md",
  "spec/CONTEXT_PROTOCOL.md",
  "spec/METADATA_SCHEMA.md",
  "spec/LIFECYCLE.md",
  "spec/PRECEDENCE.md",
  "spec/PRIVACY_AND_RETENTION.md",
  "spec/RETRIEVAL_RULES.md",
];

const BOOT_PATHS = [
  "AGENTS.md",
  "ai-context/AI_CONTEXT.md",
  "ai-context/CONTEXT_BUDGET.md",
  "ai-context/maps/RETRIEVAL_INDEX.md",
  "ai-context/plans/active/current-plan.md",
];

const SECRET_PATTERN = /\b(?:sk-[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16})\b/g;

function redact(value) {
  return typeof value === "string" ? value.replace(SECRET_PATTERN, "[REDACTED]") : value;
}

function issue(level, code, message, file = null) {
  return { level, code, message: redact(message), file: redact(file) };
}

function lineChecks(doc, issues) {
  doc.text.split(/\r?\n/).forEach((line, index) => {
    if (line.length > 4000) issues.push(issue("error", "line-too-long", `Line ${index + 1} exceeds 4000 characters`, doc.relativePath));
    else if (line.length > 1200) issues.push(issue("warning", "line-long", `Line ${index + 1} exceeds 1200 characters`, doc.relativePath));
  });
  if (!doc.relativePath.startsWith("ai-context/archive/") && SECRET_PATTERN.test(doc.text)) {
    issues.push(issue("error", "secret-pattern", "Potential credential pattern detected; value intentionally not printed", doc.relativePath));
  }
  SECRET_PATTERN.lastIndex = 0;
}

function checkRelativeLinks(repoRoot, doc, issues) {
  for (const link of extractMarkdownLinks(doc.text)) {
    const sourceDirectory = path.posix.dirname(doc.relativePath);
    const repositoryRelative = path.posix.normalize(path.posix.join(sourceDirectory, link));
    if (!isSafeRelativePath(repositoryRelative)) {
      issues.push(issue("error", "invalid-markdown-link", "Relative Markdown link escapes the repository", doc.relativePath));
    } else if (!pathExistsSafe(repoRoot, repositoryRelative)) {
      issues.push(issue("error", "broken-markdown-link", `Missing Markdown link target: ${repositoryRelative}`, doc.relativePath));
    }
  }
}

function checkNestedAgents(repoRoot, documents, tier, issues) {
  const nestedDocs = documents.filter((doc) => isNestedAgentsFile(doc.relativePath));
  for (const doc of nestedDocs) {
    lineChecks(doc, issues);
    checkRelativeLinks(repoRoot, doc, issues);
    if (tier === "tier1") {
      if (doc.lines > 80) {
        issues.push(issue("error", "nested-agents-lines", `Nested ${doc.relativePath} exceeds 80 lines (${doc.lines} lines)`, doc.relativePath));
      } else if (doc.lines > 60) {
        issues.push(issue("warning", "nested-agents-lines", `Nested ${doc.relativePath} exceeds 60-line warning threshold (${doc.lines} lines)`, doc.relativePath));
      }
    } else {
      if (doc.bytes > 3072) {
        issues.push(issue("error", "nested-agents-budget", `Nested ${doc.relativePath} exceeds 3 KiB (${doc.bytes} bytes)`, doc.relativePath));
      } else if (doc.bytes > 2048) {
        issues.push(issue("warning", "nested-agents-budget", `Nested ${doc.relativePath} exceeds 2 KiB warning level (${doc.bytes} bytes)`, doc.relativePath));
      }
    }
  }
  return nestedDocs.length;
}

function checkGitStaleness(repoRoot, tier, options, issues) {
  if (options.noGit) return;
  const staleDays = options.staleDays ?? DEFAULT_STALE_DAYS;
  const staleCommits = options.staleCommits ?? DEFAULT_STALE_COMMITS;
  const runGit = (gitArgs) => {
    try {
      return execFileSync("git", gitArgs, {
        cwd: repoRoot,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      }).trim();
    } catch {
      return null;
    }
  };
  const topLevelRaw = runGit(["rev-parse", "--show-toplevel"]);
  if (!topLevelRaw) return;
  let topLevel;
  try {
    topLevel = fs.realpathSync.native(path.resolve(topLevelRaw));
  } catch {
    return;
  }
  if (topLevel !== repoRoot) return;

  const stateTargets = tier === "tier1"
    ? ["AGENTS.md", "ai-context/STATE.md"]
    : ["ai-context/AI_CONTEXT.md", "ai-context/plans/active"];

  const latestCodeRaw = runGit(["log", "-1", "--format=%ct", "--", ".", ":(exclude)ai-context", ":(exclude)AGENTS.md"]);
  const latestContextRaw = runGit(["log", "-1", "--format=%ct", "--", ...stateTargets]);
  if (!latestCodeRaw || !latestContextRaw) return;
  const latestCodeTs = Number.parseInt(latestCodeRaw, 10);
  const latestContextTs = Number.parseInt(latestContextRaw, 10);
  if (!Number.isFinite(latestCodeTs) || !Number.isFinite(latestContextTs)) return;

  const lagSeconds = latestCodeTs - latestContextTs;
  const lagDays = Math.floor(lagSeconds / 86400);
  if (lagDays < staleDays) return;

  const commitsRaw = runGit([
    "rev-list", "--count", `--after=${latestContextTs}`, "HEAD", "--", ".", ":(exclude)ai-context", ":(exclude)AGENTS.md",
  ]);
  const commitsSince = commitsRaw ? Number.parseInt(commitsRaw, 10) : 0;
  if (Number.isFinite(commitsSince) && commitsSince >= staleCommits) {
    const primaryFile = tier === "tier1" ? "ai-context/STATE.md" : "ai-context/AI_CONTEXT.md";
    issues.push(issue(
      "warning",
      "context-stale",
      `Canonical state lags code commits by ${lagDays} days (${commitsSince} non-context commits since last update); refresh ${primaryFile}`,
      primaryFile,
    ));
  }
}

function checkExampleContracts(repoRoot, issues) {
  const required = {
    "examples/tier1-minimal": [
      "AGENTS.md", "ai-context/STATE.md", "ai-context/DECISIONS.md",
    ],
    "examples/software-repo": [
      "AGENTS.md", "ai-context/AI_CONTEXT.md", "ai-context/CONTEXT_PLAN.md", "ai-context/CONTEXT_BUDGET.md",
      "ai-context/domains/active-domain.md", "ai-context/maps/RETRIEVAL_INDEX.md",
      "ai-context/plans/active/current-plan.md",
    ],
    "examples/research-notes": [
      "ai-context/AI_CONTEXT.md", "ai-context/CONTEXT_PLAN.md", "ai-context/CONTEXT_BUDGET.md",
      "ai-context/domains/active-domain.md", "ai-context/maps/RETRIEVAL_INDEX.md",
      "ai-context/research/LITERATURE_MAP.md", "ai-context/research/SOURCES.md",
      "ai-context/research/CLAIMS_AND_EVIDENCE.md", "ai-context/research/OPEN_QUESTIONS.md",
    ],
  };
  for (const [fixture, paths] of Object.entries(required)) {
    for (const relativePath of paths) {
      const full = `${fixture}/${relativePath}`;
      if (!pathExistsSafe(repoRoot, full)) issues.push(issue("error", "fixture-missing", `Example contract path is missing: ${full}`, full));
    }
  }
  for (const doc of Object.keys(required).flatMap((root) => {
    const full = path.join(repoRoot, ...root.split("/"));
    return fs.existsSync(full) ? collectMarkdown(full) : [];
  })) {
    if (/<[^>\n]+>/.test(doc.text)) {
      issues.push(issue("error", "fixture-placeholder", "Example contains unresolved angle-bracket placeholder", slash(path.relative(repoRoot, doc.filePath))));
    }
  }
}

function appendDoctorWarnings(repoRoot, documents, selfMode, options, issues) {
  if (options.noDoctor) return;
  const doctorResult = runDoctor(repoRoot, {
    documents,
    selfMode,
    issueLevel: "warning",
  });
  for (const item of doctorResult.issues) {
    issues.push(issue("warning", item.code, item.message, item.file));
  }
}

function runTier1Checks(repoRoot, documents, options, issues) {
  for (const requiredPath of ["AGENTS.md", "ai-context/STATE.md"]) {
    if (!pathExistsSafe(repoRoot, requiredPath)) {
      issues.push(issue("error", "required-path", `Missing Tier 1 required path: ${requiredPath}`, requiredPath));
    }
  }

  const scopedDocs = documents.filter((doc) => doc.relativePath === "AGENTS.md" || doc.relativePath.startsWith("ai-context/"));
  for (const doc of scopedDocs) {
    lineChecks(doc, issues);
    checkRelativeLinks(repoRoot, doc, issues);
  }
  const nestedCount = checkNestedAgents(repoRoot, documents, "tier1", issues);

  const agentsDoc = documents.find((doc) => doc.relativePath === "AGENTS.md") || null;
  const stateDoc = documents.find((doc) => doc.relativePath === "ai-context/STATE.md") || null;
  const agentsLines = agentsDoc ? agentsDoc.lines : 0;
  const stateLines = stateDoc ? stateDoc.lines : 0;
  const agentsBytes = agentsDoc ? agentsDoc.bytes : 0;
  const stateBytes = stateDoc ? stateDoc.bytes : 0;

  if (agentsLines > 100) issues.push(issue("error", "agents-lines", `AGENTS.md exceeds 100 lines (${agentsLines} lines); keep it thin and move detail out`, "AGENTS.md"));
  else if (agentsLines > 80) issues.push(issue("warning", "agents-lines", `AGENTS.md exceeds 80-line warning threshold (${agentsLines} lines)`, "AGENTS.md"));

  if (agentsBytes > 8192) issues.push(issue("error", "agents-budget", `AGENTS.md exceeds 8 KiB (${agentsBytes} bytes)`, "AGENTS.md"));
  else if (agentsBytes > 6144) issues.push(issue("warning", "agents-budget", `AGENTS.md exceeds 6 KiB warning level (${agentsBytes} bytes)`, "AGENTS.md"));

  if (stateLines > 80) issues.push(issue("error", "state-lines", `STATE.md exceeds 80 lines (${stateLines} lines); overwrite instead of appending logs`, "ai-context/STATE.md"));
  else if (stateLines > 65) issues.push(issue("warning", "state-lines", `STATE.md exceeds 65-line warning threshold (${stateLines} lines)`, "ai-context/STATE.md"));

  if (stateBytes > 6144) issues.push(issue("error", "state-budget", `STATE.md exceeds 6 KiB (${stateBytes} bytes)`, "ai-context/STATE.md"));
  else if (stateBytes > 4096) issues.push(issue("warning", "state-budget", `STATE.md exceeds 4 KiB warning level (${stateBytes} bytes)`, "ai-context/STATE.md"));

  appendDoctorWarnings(repoRoot, documents, false, options, issues);
  checkGitStaleness(repoRoot, "tier1", options, issues);

  const errors = issues.filter((item) => item.level === "error");
  const warnings = issues.filter((item) => item.level === "warning");
  return {
    repo: slash(path.resolve(repoRoot)),
    tier: "tier1",
    self_mode: false,
    ok: errors.length === 0,
    metrics: {
      documents: scopedDocs.length + nestedCount,
      agents_lines: agentsLines,
      agents_bytes: agentsBytes,
      state_lines: stateLines,
      state_bytes: stateBytes,
      nested_agents: nestedCount,
      ai_context_bytes: stateBytes,
      boot_packet_bytes: agentsBytes + stateBytes,
      active_plans: stateDoc ? 1 : 0,
      errors: errors.length,
      warnings: warnings.length,
    },
    issues,
  };
}

function runTier2Checks(repoRoot, documents, selfMode, options, issues) {
  for (const requiredPath of TIER2_CORE_REQUIRED_PATHS) {
    if (!pathExistsSafe(repoRoot, requiredPath)) {
      issues.push(issue("error", "required-path", `Missing required path: ${requiredPath}`, requiredPath));
    }
  }
  if (selfMode) {
    for (const requiredPath of SELF_REQUIRED_PATHS) {
      if (!pathExistsSafe(repoRoot, requiredPath)) {
        issues.push(issue("error", "required-path", `Missing required path: ${requiredPath}`, requiredPath));
      }
    }
  } else if (!pathExistsSafe(repoRoot, "AGENTS.md")) {
    issues.push(issue("warning", "agents-missing", "Root AGENTS.md entry is missing; add a thin cross-tool router", "AGENTS.md"));
  }

  const ids = new Map();
  for (const doc of documents) {
    lineChecks(doc, issues);
    if (doc.hasFrontmatter && doc.data.id) {
      if (ids.has(doc.data.id)) issues.push(issue("error", "duplicate-id", `Duplicate document id; first declaration is ${ids.get(doc.data.id)}`, doc.relativePath));
      else ids.set(doc.data.id, doc.relativePath);
    }
    if (isManagedDocument(doc)) {
      if (!doc.hasFrontmatter) {
        if (!doc.relativePath.startsWith("ai-context/plans/active/")) {
          issues.push(issue("warning", "metadata-missing", "Managed document has no Tier 2 frontmatter", doc.relativePath));
        }
      } else {
        for (const key of ["context_version", "id", "type", "status", "authority", "visibility", "updated"]) {
          if (doc.data[key] === undefined || doc.data[key] === "") {
            issues.push(issue("error", "metadata-required", `Missing frontmatter field '${key}'`, doc.relativePath));
          }
        }
        const { type, status, authority, visibility, updated, related } = doc.data;
        if (!ALLOWED_CONTEXT_VERSIONS.has(doc.data.context_version)) {
          issues.push(issue("error", "context-version", "context_version must be 2 or 3", doc.relativePath));
        }
        if (type && !TYPES.has(type)) issues.push(issue("error", "invalid-type", "Invalid type value", doc.relativePath));
        if (status && !STATUSES.has(status)) issues.push(issue("error", "invalid-status", "Invalid status value", doc.relativePath));
        if (authority && !AUTHORITIES.has(authority)) issues.push(issue("error", "invalid-authority", "Invalid authority value", doc.relativePath));
        if (visibility && !VISIBILITIES.has(visibility)) issues.push(issue("error", "invalid-visibility", "Invalid visibility value", doc.relativePath));
        if (updated && !/^\d{4}-\d{2}-\d{2}$/.test(String(updated))) issues.push(issue("error", "invalid-date", "Invalid updated date", doc.relativePath));
        if (related && !Array.isArray(related)) issues.push(issue("error", "related-shape", "related must be an array", doc.relativePath));
      }
    }

    const shouldCheckRefs = doc.relativePath !== "ai-context/maps/CONTEXT_INDEX.md" &&
      doc.data.authority !== "derived" &&
      (doc.relativePath === "PROTOCOL.md" || doc.relativePath.startsWith("ai-context/") || doc.relativePath.startsWith("spec/"));
    if (shouldCheckRefs && !doc.relativePath.startsWith("ai-context/archive/")) {
      for (const ref of extractContextReferences(doc.text)) {
        if (selfMode && PROTOCOL_CONCEPT_REFS.has(ref)) continue;
        if (!isSafeRelativePath(ref)) issues.push(issue("error", "invalid-reference", "Context reference contains an invalid path segment", doc.relativePath));
        else if (!pathExistsSafe(repoRoot, ref)) issues.push(issue("error", "broken-ref", `Missing reference: ${ref}`, doc.relativePath));
      }
    }
    checkRelativeLinks(repoRoot, doc, issues);
  }

  for (const doc of documents) {
    if (!doc.hasFrontmatter || !Array.isArray(doc.data.related)) continue;
    for (const relatedId of doc.data.related) {
      if (!ids.has(relatedId)) issues.push(issue("error", "broken-related-id", "Related document ID does not resolve", doc.relativePath));
    }
  }

  const nestedCount = checkNestedAgents(repoRoot, documents, "tier2", issues);

  // Anti-drift enforcement for ai-context/plans/active/
  const activeDirExists = pathExistsSafe(repoRoot, "ai-context/plans/active");
  const filesInActiveDir = documents.filter(
    (doc) => doc.relativePath.startsWith("ai-context/plans/active/") && !/\/README\.md$/.test(doc.relativePath),
  );
  for (const doc of filesInActiveDir) {
    if (!doc.hasFrontmatter) {
      issues.push(issue("error", "active-plan-unmanaged", "File in ai-context/plans/active/ is missing required Tier 2 frontmatter; add metadata or move it out to prevent dual-track drift", doc.relativePath));
    } else {
      if (doc.data.type !== "plan") {
        issues.push(issue("error", "active-plan-invalid-type", `File in ai-context/plans/active/ must have type 'plan', got '${doc.data.type}'`, doc.relativePath));
      }
      if (TERMINAL_PLAN_STATUSES.has(doc.data.status)) {
        issues.push(issue("error", "active-plan-stale-status", `Plan in ai-context/plans/active/ has terminal status '${doc.data.status}'; move it to archive`, doc.relativePath));
      }
    }
  }

  const activePlanSet = new Set(filesInActiveDir.map((doc) => doc.relativePath));
  for (const doc of documents) {
    if (doc.data.type === "plan" && doc.data.status === "active" && doc.relativePath.startsWith("ai-context/") && !doc.relativePath.startsWith("ai-context/archive/")) {
      activePlanSet.add(doc.relativePath);
    }
  }
  const activePlanCount = activePlanSet.size;
  if ((selfMode || activeDirExists || activePlanCount > 0) && activePlanCount !== 1) {
    issues.push(issue("error", "active-plan-count", `Expected exactly one internal active plan, found ${activePlanCount}`));
  }

  const agentBytes = pathExistsSafe(repoRoot, "AGENTS.md") ? fs.statSync(path.join(repoRoot, "AGENTS.md")).size : 0;
  if (agentBytes > 4096) issues.push(issue("error", "agents-budget", `AGENTS.md exceeds 4 KiB (${agentBytes} bytes)`, "AGENTS.md"));
  else if (agentBytes > 2048) issues.push(issue("warning", "agents-budget", `AGENTS.md exceeds 2 KiB warning level (${agentBytes} bytes)`, "AGENTS.md"));

  const aiPath = path.join(repoRoot, "ai-context", "AI_CONTEXT.md");
  const aiBytes = fs.existsSync(aiPath) ? fs.statSync(aiPath).size : 0;
  if (aiBytes > 12 * 1024) issues.push(issue("error", "ai-context-budget", `AI_CONTEXT.md exceeds 12 KiB (${aiBytes} bytes)`, "ai-context/AI_CONTEXT.md"));
  else if (aiBytes > 6 * 1024) issues.push(issue("warning", "ai-context-budget", `AI_CONTEXT.md exceeds 6 KiB warning level (${aiBytes} bytes)`, "ai-context/AI_CONTEXT.md"));

  let bootBytes = 0;
  for (const bootPath of BOOT_PATHS) if (pathExistsSafe(repoRoot, bootPath)) bootBytes += fs.statSync(path.join(repoRoot, ...bootPath.split("/"))).size;
  if (bootBytes > 32 * 1024) issues.push(issue("error", "boot-budget", `Startup packet exceeds 32 KiB (${bootBytes} bytes)`));
  else if (bootBytes > 24 * 1024) issues.push(issue("warning", "boot-budget", `Startup packet exceeds 24 KiB warning level (${bootBytes} bytes)`));

  if (selfMode) checkExampleContracts(repoRoot, issues);
  appendDoctorWarnings(repoRoot, documents, selfMode, options, issues);
  checkGitStaleness(repoRoot, "tier2", options, issues);

  const errors = issues.filter((item) => item.level === "error");
  const warnings = issues.filter((item) => item.level === "warning");
  return {
    repo: slash(path.resolve(repoRoot)),
    tier: "tier2",
    self_mode: selfMode,
    ok: errors.length === 0,
    metrics: {
      documents: documents.length,
      nested_agents: nestedCount,
      ai_context_bytes: aiBytes,
      boot_packet_bytes: bootBytes,
      active_plans: activePlanCount,
      errors: errors.length,
      warnings: warnings.length,
    },
    issues,
  };
}

export function runChecks(inputRoot, options = {}) {
  const repoRoot = resolveProjectRoot(inputRoot);
  const issues = [];
  const requestedTier = options.tier || null;
  const selfMode = options.self === true || (!requestedTier && isProtocolRepo(repoRoot));
  const tier = requestedTier || (selfMode ? "tier2" : detectTier(repoRoot));
  const documents = collectMarkdown(repoRoot);

  if (tier === "tier1") return runTier1Checks(repoRoot, documents, options, issues);
  if (tier === "tier2") return runTier2Checks(repoRoot, documents, selfMode, options, issues);

  issues.push(issue("error", "no-context-found", "No AIContextKit structure detected; add Tier 1 (AGENTS.md + ai-context/STATE.md) or pass --tier 1|2"));
  return {
    repo: slash(path.resolve(repoRoot)),
    tier: "none",
    self_mode: false,
    ok: false,
    metrics: {
      documents: documents.length,
      nested_agents: 0,
      ai_context_bytes: 0,
      boot_packet_bytes: 0,
      active_plans: 0,
      errors: 1,
      warnings: 0,
    },
    issues,
  };
}
