import fs from "node:fs";
import path from "node:path";

export const TYPES = new Set([
  "profile", "policy", "plan", "decision", "map", "report", "handoff",
  "domain", "template", "example", "specification", "repair_plan", "archive", "index",
]);
export const STATUSES = new Set([
  "active", "proposed", "accepted", "blocked", "completed", "rejected", "superseded", "archived",
]);
export const TERMINAL_PLAN_STATUSES = new Set(["completed", "archived", "superseded", "rejected"]);
export const ALLOWED_CONTEXT_VERSIONS = new Set([2, 3]);
export const AUTHORITIES = new Set(["canonical", "derived", "reference"]);
export const VISIBILITIES = new Set(["public", "internal", "sensitive"]);
export const DEFAULT_STALE_DAYS = 30;
export const DEFAULT_STALE_COMMITS = 10;
export const DISCOVERY_LIMITS = Object.freeze({
  maxDepth: 64,
  maxFiles: 10000,
  maxEntries: 20000,
  maxEntriesPerDirectory: 5000,
  maxMarkdownFiles: 2000,
  maxFileBytes: 2 * 1024 * 1024,
  maxTotalMarkdownBytes: 32 * 1024 * 1024,
});

export function slash(value) {
  return value.split(path.sep).join("/");
}

function parsePositiveInt(raw, flag) {
  const value = Number.parseInt(raw, 10);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`Invalid value for ${flag}: expected a positive integer, got '${raw}'`);
  }
  return value;
}

function validateGitBase(raw) {
  if (typeof raw !== "string") {
    throw new Error("Invalid value for --base: expected a Git revision");
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error("Invalid value for --base: expected a non-empty Git revision");
  }
  if (trimmed.startsWith("-")) {
    throw new Error(`Invalid value for --base: revision must not start with '-' (got '${trimmed}')`);
  }
  if (/[\s\0]/.test(trimmed)) {
    throw new Error("Invalid value for --base: revision must not contain whitespace or NUL characters");
  }
  return trimmed;
}

export function parseBaseRef(raw) {
  return validateGitBase(raw);
}

export function parseArgs(argv) {
  const args = {
    root: process.cwd(),
    json: false,
    strict: false,
    check: false,
    apply: false,
    changed: false,
    base: null,
    tier: null,
    self: false,
    noGit: false,
    noDoctor: false,
    forcePaths: false,
    staleDays: DEFAULT_STALE_DAYS,
    staleCommits: DEFAULT_STALE_COMMITS,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (value === "--root") args.root = path.resolve(argv[++index]);
    else if (value === "--json") args.json = true;
    else if (value === "--strict") args.strict = true;
    else if (value === "--check") args.check = true;
    else if (value === "--apply") args.apply = true;
    else if (value === "--changed") args.changed = true;
    else if (value === "--base") args.base = validateGitBase(argv[++index]);
    else if (value.startsWith("--base=")) args.base = validateGitBase(value.slice("--base=".length));
    else if (value === "--self") args.self = true;
    else if (value === "--no-git") args.noGit = true;
    else if (value === "--no-doctor") args.noDoctor = true;
    else if (value === "--force-paths") args.forcePaths = true;
    else if (value === "--tier") {
      const raw = argv[++index];
      if (raw === "1" || raw === "tier1") args.tier = "tier1";
      else if (raw === "2" || raw === "tier2") args.tier = "tier2";
      else throw new Error(`Invalid value for --tier: expected 1 or 2, got '${raw}'`);
    } else if (value === "--stale-days") {
      args.staleDays = parsePositiveInt(argv[++index], "--stale-days");
    } else if (value === "--stale-commits") {
      args.staleCommits = parsePositiveInt(argv[++index], "--stale-commits");
    }
  }
  return args;
}

export function isInsideRoot(root, candidate) {
  const resolvedRoot = path.resolve(root);
  const resolvedCandidate = path.resolve(candidate);
  const relative = path.relative(resolvedRoot, resolvedCandidate);
  return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
}

export function resolveProjectRoot(root) {
  const resolved = path.resolve(root);
  if (!fs.existsSync(resolved)) throw new Error(`Project root does not exist: ${resolved}`);
  const stat = fs.lstatSync(resolved);
  if (stat.isSymbolicLink()) throw new Error("Project root must not be a symbolic link or junction");
  if (!stat.isDirectory()) throw new Error(`Project root is not a directory: ${resolved}`);
  return fs.realpathSync.native(resolved);
}

export function isSafeRelativePath(relativePath) {
  if (typeof relativePath !== "string" || !relativePath || path.isAbsolute(relativePath)) return false;
  const normalized = relativePath.replace(/\\/g, "/").replace(/\/+$/, "");
  if (!normalized) return false;
  const segments = normalized.split("/");
  return segments.every((segment) => segment && segment !== "." && segment !== "..");
}

export function safePath(root, relativePath) {
  if (!isSafeRelativePath(relativePath)) throw new Error("Invalid project-relative path");
  const realRoot = resolveProjectRoot(root);
  const candidate = path.resolve(realRoot, relativePath);
  if (!isInsideRoot(realRoot, candidate)) throw new Error("Path escapes project root");
  let current = realRoot;
  for (const segment of path.relative(realRoot, candidate).split(path.sep).filter(Boolean)) {
    current = path.join(current, segment);
    if (!fs.existsSync(current)) break;
    const stat = fs.lstatSync(current);
    if (stat.isSymbolicLink()) throw new Error("Symbolic link or junction is not allowed");
    const realCurrent = fs.realpathSync.native(current);
    if (!isInsideRoot(realRoot, realCurrent)) throw new Error("Resolved path escapes project root");
  }
  return candidate;
}

export function pathExistsSafe(root, relativePath) {
  return fs.existsSync(safePath(root, relativePath));
}

export function detectTier(repoRoot) {
  const realRoot = resolveProjectRoot(repoRoot);
  const tier2Markers = [
    "ai-context/AI_CONTEXT.md",
    "ai-context/CONTEXT_BUDGET.md",
    "ai-context/plans",
    "ai-context/maps/RETRIEVAL_INDEX.md",
  ];
  if (tier2Markers.some((marker) => pathExistsSafe(realRoot, marker))) return "tier2";
  const tier1Markers = ["ai-context/STATE.md", "AGENTS.md"];
  if (tier1Markers.some((marker) => pathExistsSafe(realRoot, marker))) return "tier1";
  return "none";
}

export function isProtocolRepo(repoRoot) {
  const realRoot = resolveProjectRoot(repoRoot);
  return pathExistsSafe(realRoot, "spec/CONTEXT_PROTOCOL.md") && pathExistsSafe(realRoot, "examples/software-repo");
}

// Shared conceptual path tokens cited in normative docs of the protocol repo itself
export const PROTOCOL_CONCEPT_REFS = new Set([
  "ai-context/STATE.md",
  "ai-context/DECISIONS.md",
  "ai-context/plans/active/",
  "ai-context/plans/archived/",
  "ai-context/plans/archived",
  "ai-context/archive/plans/",
  "ai-context/decisions/0001-",
  "ai-context/decisions/NNNN-",
]);

const NESTED_AGENTS_EXCLUDED_PREFIXES = ["examples/", "templates/", "adapters/", "skills/", "ai-context/archive/"];

export function isNestedAgentsFile(relativePath) {
  if (relativePath === "AGENTS.md") return false;
  if (!relativePath.endsWith("/AGENTS.md")) return false;
  return !NESTED_AGENTS_EXCLUDED_PREFIXES.some((prefix) => relativePath.startsWith(prefix));
}

export function countLines(text) {
  const normalized = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  if (!normalized) return 0;
  const trimmed = normalized.endsWith("\n") ? normalized.slice(0, -1) : normalized;
  if (!trimmed) return 0;
  return trimmed.split("\n").length;
}

export function walkFiles(rootDir, options = {}) {
  if (!fs.existsSync(rootDir)) return [];
  const ignored = new Set(options.ignored || [".git", "node_modules", "dist", "build", "coverage"]);
  const maxDepth = options.maxDepth ?? DISCOVERY_LIMITS.maxDepth;
  const maxFiles = options.maxFiles ?? DISCOVERY_LIMITS.maxFiles;
  const maxEntries = options.maxEntries ?? DISCOVERY_LIMITS.maxEntries;
  const maxEntriesPerDirectory = options.maxEntriesPerDirectory ?? DISCOVERY_LIMITS.maxEntriesPerDirectory;
  const realRoot = resolveProjectRoot(rootDir);
  const result = [];
  const stack = [{ directory: realRoot, depth: 0 }];
  let entryCount = 0;
  while (stack.length) {
    const { directory, depth } = stack.pop();
    if (depth > maxDepth) throw new Error(`Discovery depth exceeds limit (${maxDepth})`);
    let directoryEntries = 0;
    const handle = fs.opendirSync(directory);
    try {
      let entry;
      while ((entry = handle.readSync()) !== null) {
        entryCount += 1;
        directoryEntries += 1;
        if (entryCount > maxEntries) throw new Error(`Discovery entry count exceeds limit (${maxEntries})`);
        if (directoryEntries > maxEntriesPerDirectory) throw new Error(`Directory entry count exceeds limit (${maxEntriesPerDirectory})`);
        if (entry.isDirectory() && ignored.has(entry.name)) continue;
        const fullPath = path.join(directory, entry.name);
        if (entry.isSymbolicLink()) continue;
        if (entry.isDirectory()) stack.push({ directory: fullPath, depth: depth + 1 });
        else if (entry.isFile()) {
          result.push(fullPath);
          if (result.length > maxFiles) throw new Error(`Discovery file count exceeds limit (${maxFiles})`);
        }
      }
    } finally {
      handle.closeSync();
    }
  }
  return result.sort();
}

function sameFile(left, right) {
  return left.dev === right.dev && left.ino === right.ino;
}

export function readRegularFileBounded(root, filePath, maxBytes) {
  const realRoot = resolveProjectRoot(root);
  const descriptor = fs.openSync(filePath, "r");
  try {
    const openedStat = fs.fstatSync(descriptor);
    if (!openedStat.isFile()) throw new Error("Input must be a regular file");
    if (openedStat.size > maxBytes) throw new Error(`Input exceeds per-file limit (${maxBytes} bytes)`);
    const realFile = fs.realpathSync.native(filePath);
    if (!isInsideRoot(realRoot, realFile)) throw new Error("Input resolves outside project root");
    if (!sameFile(openedStat, fs.statSync(realFile))) throw new Error("Input changed during validation");
    return readDescriptorBounded(descriptor, maxBytes);
  } finally {
    fs.closeSync(descriptor);
  }
}

export function readDescriptorBounded(descriptor, maxBytes) {
  const stat = fs.fstatSync(descriptor);
  if (stat.size > maxBytes) throw new Error(`Input exceeds per-file limit (${maxBytes} bytes)`);
  const buffer = Buffer.alloc(Math.min(maxBytes + 1, stat.size + 1));
  let offset = 0;
  while (offset < buffer.length) {
    const read = fs.readSync(descriptor, buffer, offset, buffer.length - offset, offset);
    if (read === 0) break;
    offset += read;
  }
  if (offset > maxBytes) throw new Error(`Input exceeds per-file limit (${maxBytes} bytes)`);
  return buffer.subarray(0, offset).toString("utf8");
}

function parseScalar(value) {
  const trimmed = value.trim();
  if (trimmed === "[]") return [];
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    return trimmed.slice(1, -1).split(",").map((item) => item.trim().replace(/^['\"]|['\"]$/g, "")).filter(Boolean);
  }
  if (/^\d+$/.test(trimmed)) return Number.parseInt(trimmed, 10);
  return trimmed.replace(/^['\"]|['\"]$/g, "");
}

export function parseFrontmatter(text) {
  const normalized = text.replace(/^\uFEFF/, "");
  if (!normalized.startsWith("---\n") && !normalized.startsWith("---\r\n")) {
    return { data: {}, body: normalized, hasFrontmatter: false };
  }
  const lines = normalized.split(/\r?\n/);
  const end = lines.indexOf("---", 1);
  if (end < 0) return { data: {}, body: normalized, hasFrontmatter: false };
  const data = {};
  let arrayKey = null;
  for (const line of lines.slice(1, end)) {
    const listMatch = line.match(/^\s+-\s+(.+)$/);
    if (listMatch && arrayKey) {
      data[arrayKey].push(parseScalar(listMatch[1]));
      continue;
    }
    const match = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!match) continue;
    const [, key, rawValue] = match;
    if (!rawValue.trim()) {
      data[key] = [];
      arrayKey = key;
    } else {
      data[key] = parseScalar(rawValue);
      arrayKey = null;
    }
  }
  return { data, body: lines.slice(end + 1).join("\n"), hasFrontmatter: true };
}

export function collectMarkdown(repoRoot) {
  const realRoot = resolveProjectRoot(repoRoot);
  const markdownFiles = walkFiles(realRoot).filter((filePath) => filePath.toLowerCase().endsWith(".md"));
  if (markdownFiles.length > DISCOVERY_LIMITS.maxMarkdownFiles) {
    throw new Error(`Markdown file count exceeds limit (${DISCOVERY_LIMITS.maxMarkdownFiles})`);
  }
  let totalBytes = 0;
  return markdownFiles.map((filePath) => {
    const text = readRegularFileBounded(realRoot, filePath, DISCOVERY_LIMITS.maxFileBytes);
    const bytes = Buffer.byteLength(text, "utf8");
    totalBytes += bytes;
    if (totalBytes > DISCOVERY_LIMITS.maxTotalMarkdownBytes) throw new Error(`Markdown input exceeds aggregate limit (${DISCOVERY_LIMITS.maxTotalMarkdownBytes} bytes)`);
    return {
      filePath,
      relativePath: slash(path.relative(realRoot, filePath)),
      text,
      bytes,
      lines: countLines(text),
      ...parseFrontmatter(text),
    };
  });
}

export function isManagedDocument(doc) {
  if (doc.relativePath.startsWith("ai-context/archive/")) return false;
  if (doc.relativePath.startsWith("templates/tier1/")) return false;
  if (doc.relativePath.startsWith("examples/tier1-minimal/")) return false;
  if (/^examples\/[^/]+\/AGENTS\.md$/.test(doc.relativePath)) return false;
  if (doc.relativePath.startsWith("skills/")) return false;
  if (/\/(README)\.md$/.test(doc.relativePath)) return false;
  return doc.relativePath === "PROTOCOL.md" ||
    doc.relativePath.startsWith("ai-context/") ||
    doc.relativePath.startsWith("spec/") ||
    doc.relativePath.startsWith("domains/") ||
    doc.relativePath.startsWith("templates/") ||
    doc.relativePath.startsWith("examples/");
}

export function firstHeading(body, fallback) {
  const match = body.match(/^#\s+(.+)$/m);
  return match ? match[1].trim() : fallback;
}

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KiB`;
}

export function extractContextReferences(text) {
  const refs = [];
  const pattern = /(?<![A-Za-z0-9_.-])((?:ai-context|spec)\/[A-Za-z0-9_./-]+)/g;
  for (const match of text.matchAll(pattern)) {
    refs.push(match[1].replace(/[.,;:)]+$/g, ""));
  }
  return [...new Set(refs)];
}

export function extractMarkdownLinks(text) {
  const links = [];
  const pattern = /\[[^\]]*\]\(([^)]+)\)/g;
  for (const match of text.matchAll(pattern)) {
    const target = match[1].trim().replace(/^<|>$/g, "").split("#", 1)[0];
    if (!target || /^(?:[a-z][a-z0-9+.-]+:|#)/i.test(target)) continue;
    links.push(target.replace(/\\/g, "/"));
  }
  return [...new Set(links)];
}
