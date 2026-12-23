import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { isInsideRoot, parseFrontmatter } from "./core.mjs";

export const DEFAULT_REPO = "GitCodeNS/ai-context-kit";
export const REPO_PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
export const ALLOWED_TIERS = new Set(["tier1", "tier2", "both"]);
export const ALLOWED_TARGETS = new Set(["protocol", "template", "skill", "domain", "tooling"]);
export const ALLOWED_FEEDBACK_STATUSES = new Set(["pending", "integrated", "dismissed"]);

const SECRET_RULES = [
  { code: "secret-api-key", label: "API key or token pattern", pattern: /\b(?:sk-[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AKIA[0-9A-Z]{16})\b/ },
  { code: "secret-private-key", label: "private key header", pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { code: "secret-bearer", label: "bearer authorization token", pattern: /\bBearer\s+[A-Za-z0-9._\-+/=]{20,}\b/i },
];

const WARNING_RULES = [
  { code: "local-path-windows", label: "Windows absolute path detected; sanitize before publishing", pattern: /\b[A-Za-z]:\\(?:Users|Items|Projects|Workspace|home|work)\\[^\s"'`)]+/i },
  { code: "local-path-posix", label: "POSIX home absolute path detected; sanitize before publishing", pattern: /(?:^|[\s"'`(])\/(?:Users|home)\/[A-Za-z0-9._-]+\/[^\s"'`)]+/ },
  { code: "private-ip", label: "Private IPv4 address detected; verify it is intentional/synthetic", pattern: /\b(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})\b/ },
];

export function getDefaultInboxDir(env = process.env) {
  if (env.AICONTEXTKIT_INBOX && env.AICONTEXTKIT_INBOX.trim()) {
    return path.resolve(env.AICONTEXTKIT_INBOX.trim());
  }
  return path.join(os.homedir(), ".ai-context-kit", "inbox");
}

export function validateRepo(repo) {
  const value = String(repo || DEFAULT_REPO).trim();
  if (!REPO_PATTERN.test(value)) {
    throw new Error(`Invalid GitHub repository slug: '${value}' (expected owner/repo)`);
  }
  return value;
}

export function slugify(title) {
  const cleaned = String(title || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/g, "");
  return cleaned || "note";
}

export function scanFeedbackSafety(text) {
  const content = String(text || "");
  const errors = [];
  const warnings = [];
  for (const rule of SECRET_RULES) {
    if (rule.pattern.test(content)) {
      errors.push({ code: rule.code, message: `Potential ${rule.label} detected; value intentionally not printed` });
    }
  }
  for (const rule of WARNING_RULES) {
    if (rule.pattern.test(content)) {
      warnings.push({ code: rule.code, message: rule.label });
    }
  }
  return { ok: errors.length === 0, errors, warnings };
}

export function resolveInboxDir(inboxDir = getDefaultInboxDir(), { create = false } = {}) {
  const resolved = path.resolve(inboxDir);
  if (fs.existsSync(resolved)) {
    const stat = fs.lstatSync(resolved);
    if (stat.isSymbolicLink()) throw new Error("Inbox directory must not be a symbolic link or junction");
    if (!stat.isDirectory()) throw new Error(`Inbox path is not a directory: ${resolved}`);
    return fs.realpathSync.native(resolved);
  }
  if (!create) return resolved;
  fs.mkdirSync(resolved, { recursive: true });
  const stat = fs.lstatSync(resolved);
  if (stat.isSymbolicLink()) throw new Error("Inbox directory must not be a symbolic link or junction");
  return fs.realpathSync.native(resolved);
}

export function safeInboxFile(inboxDir, filename) {
  if (typeof filename !== "string" || !filename.trim()) {
    throw new Error("Invalid feedback filename");
  }
  if (filename.includes("/") || filename.includes("\\") || filename.includes("..") || !filename.toLowerCase().endsWith(".md")) {
    throw new Error(`Invalid feedback filename: '${filename}' (must be a single .md file inside inbox)`);
  }
  const realInbox = resolveInboxDir(inboxDir, { create: false });
  if (!fs.existsSync(realInbox)) {
    throw new Error(`Feedback inbox does not exist: ${realInbox}`);
  }
  const candidate = path.resolve(realInbox, filename);
  if (!isInsideRoot(realInbox, candidate) || path.dirname(candidate) !== realInbox) {
    throw new Error("Feedback file path escapes inbox directory");
  }
  if (!fs.existsSync(candidate)) {
    throw new Error(`Feedback file not found: ${filename}`);
  }
  const stat = fs.lstatSync(candidate);
  if (stat.isSymbolicLink() || !stat.isFile()) {
    throw new Error("Feedback file must be a regular non-linked file");
  }
  const realCandidate = fs.realpathSync.native(candidate);
  if (!isInsideRoot(realInbox, realCandidate)) {
    throw new Error("Resolved feedback file escapes inbox directory");
  }
  return realCandidate;
}

function escapeYamlDoubleQuoted(value) {
  return String(value ?? "").replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r?\n/g, " ").trim();
}

function parseBoolean(value) {
  if (value === true || value === "true") return true;
  return false;
}

function serializeFeedbackDoc(meta, body) {
  const fm = [
    "---",
    `title: "${escapeYamlDoubleQuoted(meta.title)}"`,
    `created: ${meta.created}`,
    `tier: ${meta.tier}`,
    `target: ${meta.target}`,
    `status: ${meta.status}`,
    `synced: ${meta.synced ? "true" : "false"}`,
    `issue_url: "${escapeYamlDoubleQuoted(meta.issue_url || "")}"`,
    "---",
  ].join("\n");
  return `${fm}\n\n${body.trim()}\n`;
}

function buildFeedbackBody({ title, symptom, cause, proposal }) {
  return [
    `# ${title.trim()}`,
    "",
    "## Symptom",
    "",
    symptom.trim(),
    "",
    "## Root Cause / Context",
    "",
    cause.trim(),
    "",
    "## Proposed Improvement",
    "",
    proposal.trim(),
  ].join("\n");
}

function pickUniqueFilename(inboxDir, dateStr, slug) {
  let attempt = 1;
  while (true) {
    const suffix = attempt === 1 ? "" : `-${attempt}`;
    const filename = `${dateStr}-${slug}${suffix}.md`;
    if (!fs.existsSync(path.join(inboxDir, filename))) return filename;
    attempt += 1;
  }
}

export function addFeedbackItem(options = {}) {
  const title = String(options.title || "").trim();
  const tier = String(options.tier || "both").trim();
  const target = String(options.target || "protocol").trim();
  const symptom = String(options.symptom || "").trim();
  const cause = String(options.cause || "").trim();
  const proposal = String(options.proposal || "").trim();
  const created = String(options.created || new Date().toISOString().slice(0, 10)).trim();
  const dryRun = Boolean(options.dryRun);

  if (!title) throw new Error("Missing required field: --title");
  if (!ALLOWED_TIERS.has(tier)) throw new Error(`Invalid --tier '${tier}' (expected: tier1, tier2, both)`);
  if (!ALLOWED_TARGETS.has(target)) throw new Error(`Invalid --target '${target}' (expected: protocol, template, skill, domain, tooling)`);
  if (!symptom) throw new Error("Missing required field: --symptom");
  if (!cause) throw new Error("Missing required field: --cause");
  if (!proposal) throw new Error("Missing required field: --proposal");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(created)) throw new Error(`Invalid date '${created}' (expected YYYY-MM-DD)`);

  const meta = {
    title,
    created,
    tier,
    target,
    status: "pending",
    synced: false,
    issue_url: "",
  };
  const body = buildFeedbackBody({ title, symptom, cause, proposal });
  const content = serializeFeedbackDoc(meta, body);
  const safety = scanFeedbackSafety(content);
  if (!safety.ok) {
    throw new Error(`Feedback blocked by safety scan: ${safety.errors.map((e) => e.message).join("; ")}`);
  }

  const realInbox = resolveInboxDir(options.inboxDir || getDefaultInboxDir(), { create: !dryRun });
  const slug = slugify(title);
  const filename = fs.existsSync(realInbox) ? pickUniqueFilename(realInbox, created, slug) : `${created}-${slug}.md`;
  const filePath = path.join(realInbox, filename);

  if (!dryRun) {
    fs.writeFileSync(filePath, content, { encoding: "utf8", flag: "wx" });
  }
  return { filename, filePath, dryRun, meta, content, safety };
}

export function listFeedbackItems(options = {}) {
  const realInbox = resolveInboxDir(options.inboxDir || getDefaultInboxDir(), { create: false });
  if (!fs.existsSync(realInbox)) return [];
  const includeAll = Boolean(options.includeAll);
  const entries = fs.readdirSync(realInbox, { withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.isSymbolicLink() && entry.name.toLowerCase().endsWith(".md"))
    .map((entry) => entry.name)
    .sort();

  const items = [];
  for (const filename of entries) {
    const filePath = safeInboxFile(realInbox, filename);
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed = parseFrontmatter(raw);
    const meta = {
      title: String(parsed.data.title || filename),
      created: String(parsed.data.created || ""),
      tier: String(parsed.data.tier || "both"),
      target: String(parsed.data.target || "protocol"),
      status: String(parsed.data.status || "pending"),
      synced: parseBoolean(parsed.data.synced),
      issue_url: String(parsed.data.issue_url || ""),
    };
    const isActive = meta.status === "pending" || !meta.synced;
    if (!includeAll && !isActive) continue;
    items.push({ filename, filePath, meta, body: parsed.body.trim(), raw });
  }
  return items;
}

function defaultPublishIssue({ repo, title, body, label }) {
  const ghArgs = ["issue", "create", "--repo", repo, "--title", title, "--body", body];
  if (label && String(label).trim()) {
    ghArgs.push("--label", String(label).trim());
  }
  const output = execFileSync("gh", ghArgs, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
  const match = output.match(/https:\/\/github\.com\/\S+/);
  return match ? match[0] : output;
}

export function syncFeedbackItems(options = {}) {
  const repo = validateRepo(options.repo || process.env.AICONTEXTKIT_REPO || DEFAULT_REPO);
  const apply = Boolean(options.apply);
  const allowPaths = Boolean(options.allowPaths);
  const label = options.label ? String(options.label).trim() : "";
  const publishIssue = options.publishIssue || defaultPublishIssue;
  const inboxDir = options.inboxDir || getDefaultInboxDir();

  const pending = listFeedbackItems({ inboxDir, includeAll: true })
    .filter((item) => item.meta.status === "pending" && !item.meta.synced);

  const results = [];
  for (const item of pending) {
    const safety = scanFeedbackSafety(item.raw);
    if (!safety.ok) {
      results.push({ filename: item.filename, action: "blocked", reason: safety.errors.map((e) => e.message).join("; "), safety });
      continue;
    }
    if (!allowPaths && safety.warnings.length > 0) {
      results.push({
        filename: item.filename,
        action: apply ? "blocked-warning" : "would-block-warning",
        reason: `${safety.warnings.map((w) => w.message).join("; ")} (sanitize or pass --allow-paths)`,
        safety,
      });
      continue;
    }
    if (!apply) {
      results.push({ filename: item.filename, action: "would-sync", repo, safety });
      continue;
    }

    const issueTitle = `[Feedback][${item.meta.target}] ${item.meta.title}`;
    const issueBody = `${item.body}\n\n---\n- Tier: \`${item.meta.tier}\`\n- Target: \`${item.meta.target}\`\n- Recorded: \`${item.meta.created}\`\n`;
    try {
      const issueUrl = publishIssue({ repo, title: issueTitle, body: issueBody, label, item });
      const updatedMeta = { ...item.meta, synced: true, issue_url: String(issueUrl || "") };
      const updatedContent = serializeFeedbackDoc(updatedMeta, item.body);
      fs.writeFileSync(item.filePath, updatedContent, "utf8");
      results.push({ filename: item.filename, action: "synced", issue_url: updatedMeta.issue_url, safety });
    } catch (error) {
      const stderr = error?.stderr ? String(error.stderr).trim() : "";
      const detail = stderr || error?.message || "Unknown publish error";
      results.push({
        filename: item.filename,
        action: "offline-kept",
        reason: detail,
        safety,
      });
    }
  }
  return { repo, apply, total: pending.length, results };
}

export function markFeedbackItem(options = {}) {
  const inboxDir = options.inboxDir || getDefaultInboxDir();
  const filename = options.filename;
  const status = String(options.status || "").trim();
  if (!ALLOWED_FEEDBACK_STATUSES.has(status)) {
    throw new Error(`Invalid status '${status}' (expected: pending, integrated, dismissed)`);
  }
  const filePath = safeInboxFile(inboxDir, filename);
  const raw = fs.readFileSync(filePath, "utf8");
  const parsed = parseFrontmatter(raw);
  const updatedMeta = {
    title: String(parsed.data.title || filename),
    created: String(parsed.data.created || new Date().toISOString().slice(0, 10)),
    tier: String(parsed.data.tier || "both"),
    target: String(parsed.data.target || "protocol"),
    status,
    synced: parseBoolean(parsed.data.synced),
    issue_url: String(parsed.data.issue_url || ""),
  };
  fs.writeFileSync(filePath, serializeFeedbackDoc(updatedMeta, parsed.body.trim()), "utf8");
  return { filename, filePath, meta: updatedMeta };
}
