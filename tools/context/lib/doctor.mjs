import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import {
  PROTOCOL_CONCEPT_REFS, collectMarkdown, extractMarkdownLinks, isNestedAgentsFile,
  isProtocolRepo, isSafeRelativePath, parseBaseRef, pathExistsSafe, resolveProjectRoot, slash,
} from "./core.mjs";

const CODE_FILE_EXT_PATTERN = /\.(?:mjs|cjs|js|ts|tsx|jsx|py|rs|go|md|json|toml|yaml|yml|cmd|ps1|sh|css|html|sql)$/i;
const REAL_REPO_MARKERS = ["package.json", "pyproject.toml", "Cargo.toml", "go.mod", ".git"];
const EXCLUDED_PATH_PREFIXES = ["origin/", "HEAD", "feedback/", "path/to/", "http:", "https:"];

function stripFencedBlocks(text) {
  return String(text || "").replace(/```[\s\S]*?```/g, "");
}

function readPackageScripts(repoRoot) {
  const pkgPath = path.join(repoRoot, "package.json");
  if (!fs.existsSync(pkgPath)) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(pkgPath, "utf8").replace(/^\uFEFF/, ""));
    if (!parsed || typeof parsed !== "object" || !parsed.scripts || typeof parsed.scripts !== "object") {
      return new Set();
    }
    return new Set(Object.keys(parsed.scripts));
  } catch {
    return null;
  }
}

function hasRealProjectMarker(repoRoot) {
  return REAL_REPO_MARKERS.some((marker) => fs.existsSync(path.join(repoRoot, marker)));
}

function isHotDocument(relativePath) {
  if (relativePath === "AGENTS.md") return true;
  if (isNestedAgentsFile(relativePath)) return true;
  if (relativePath === "ai-context/STATE.md") return true;
  if (relativePath === "ai-context/AI_CONTEXT.md") return true;
  if (relativePath.startsWith("ai-context/plans/active/") && relativePath.endsWith(".md") && !/\/README\.md$/.test(relativePath)) {
    return true;
  }
  return false;
}

function isCandidateRepoPath(rawToken) {
  const token = rawToken.trim().replace(/\\/g, "/");
  if (!token || !token.includes("/")) return false;
  if (/[\s*?<>|{}$:]/.test(token)) return false;
  if (token.startsWith("/") || token.startsWith("~") || token.startsWith(".") || token.startsWith("-")) return false;
  if (token.includes("...") || token.includes("..")) return false;
  if (EXCLUDED_PATH_PREFIXES.some((prefix) => token.startsWith(prefix))) return false;
  if (token.endsWith("/")) return true;
  return CODE_FILE_EXT_PATTERN.test(token);
}

function pathExistsFromRootOrDoc(repoRoot, docRelativePath, candidate) {
  const normalized = candidate.replace(/\/+$/, "");
  if (!isSafeRelativePath(normalized)) return true;
  if (pathExistsSafe(repoRoot, normalized)) return true;
  const docDir = path.posix.dirname(docRelativePath);
  if (docDir && docDir !== ".") {
    const relativeToDoc = path.posix.normalize(path.posix.join(docDir, normalized));
    if (isSafeRelativePath(relativeToDoc) && pathExistsSafe(repoRoot, relativeToDoc)) return true;
  }
  return false;
}

function runGit(repoRoot, gitArgs) {
  try {
    return execFileSync("git", gitArgs, {
      cwd: repoRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      timeout: 5000,
      maxBuffer: 4 * 1024 * 1024,
    });
  } catch {
    return null;
  }
}

function parseNameStatusZ(rawOutput) {
  if (!rawOutput) return [];
  const tokens = rawOutput.split("\0");
  const removed = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const status = tokens[i];
    if (!status) continue;
    const code = status[0];
    if (code === "D") {
      const oldPath = tokens[i + 1];
      i += 1;
      if (oldPath) {
        const normalized = oldPath.replace(/\\/g, "/").replace(/\/+$/, "");
        if (isSafeRelativePath(normalized)) removed.push({ status: "D", oldPath: normalized, newPath: null });
      }
    } else if (code === "R") {
      const oldPath = tokens[i + 1];
      const newPath = tokens[i + 2];
      i += 2;
      if (oldPath) {
        const normalizedOld = oldPath.replace(/\\/g, "/").replace(/\/+$/, "");
        const rawNew = newPath ? newPath.replace(/\\/g, "/").replace(/\/+$/, "") : null;
        const normalizedNew = rawNew && isSafeRelativePath(rawNew) ? rawNew : null;
        if (isSafeRelativePath(normalizedOld)) {
          removed.push({ status: "R", oldPath: normalizedOld, newPath: normalizedNew });
        }
      }
    } else if (code === "C") {
      i += 2;
    } else {
      i += 1;
    }
  }
  return removed;
}

function collectChangedDeletions(repoRoot, baseRef) {
  const validBase = baseRef !== null && baseRef !== undefined ? parseBaseRef(baseRef) : null;
  const topLevelRaw = runGit(repoRoot, ["rev-parse", "--show-toplevel"]);
  if (topLevelRaw === null || !topLevelRaw.trim()) {
    return {
      enabled: true,
      git_available: false,
      base: validBase,
      base_error: null,
      entries: [],
    };
  }
  let topLevel;
  try {
    topLevel = fs.realpathSync.native(path.resolve(topLevelRaw.trim()));
  } catch {
    return {
      enabled: true,
      git_available: false,
      base: validBase,
      base_error: null,
      entries: [],
    };
  }
  if (topLevel !== repoRoot) {
    return {
      enabled: true,
      git_available: false,
      base: validBase,
      base_error: null,
      entries: [],
    };
  }

  let diffOutput = null;
  if (validBase !== null) {
    const resolved = runGit(repoRoot, ["rev-parse", "--verify", `${validBase}^{commit}`]);
    if (resolved === null || !resolved.trim()) {
      return {
        enabled: true,
        git_available: true,
        base: validBase,
        base_error: `Unable to resolve Git base revision '${validBase}'`,
        entries: [],
      };
    }
    diffOutput = runGit(repoRoot, ["diff", "--name-status", "-M", "-z", validBase, "--"]);
  } else {
    const headResolved = runGit(repoRoot, ["rev-parse", "--verify", "HEAD^{commit}"]);
    if (headResolved !== null && headResolved.trim()) {
      diffOutput = runGit(repoRoot, ["diff", "--name-status", "-M", "-z", "HEAD", "--"]);
    } else {
      const staged = runGit(repoRoot, ["diff", "--cached", "--name-status", "-M", "-z", "--"]) || "";
      const unstaged = runGit(repoRoot, ["diff", "--name-status", "-M", "-z", "--"]) || "";
      diffOutput = `${staged}${unstaged}`;
    }
  }

  const parsed = parseNameStatusZ(diffOutput || "");
  const deduped = new Map();
  for (const entry of parsed) {
    if (!pathExistsSafe(repoRoot, entry.oldPath)) {
      deduped.set(entry.oldPath, entry);
    }
  }
  return {
    enabled: true,
    git_available: true,
    base: validBase,
    base_error: null,
    entries: [...deduped.values()].sort((a, b) => a.oldPath.localeCompare(b.oldPath)),
  };
}

function normalizeDocRefToken(docRelativePath, rawToken) {
  const cleaned = String(rawToken || "")
    .trim()
    .replace(/\\/g, "/")
    .replace(/^\.\//, "")
    .replace(/\/+$/, "");
  if (!cleaned || /^https?:/i.test(cleaned)) return [];
  const candidates = new Set();
  if (isSafeRelativePath(cleaned)) candidates.add(cleaned);
  const docDir = path.posix.dirname(docRelativePath);
  if (docDir && docDir !== "." && !cleaned.startsWith("/")) {
    const relativeToDoc = path.posix.normalize(path.posix.join(docDir, cleaned));
    if (isSafeRelativePath(relativeToDoc)) candidates.add(relativeToDoc);
  }
  return [...candidates];
}

function collectReferencedTokensForChanged(doc, changedMap) {
  const inlineOnly = stripFencedBlocks(doc.text);
  const matched = new Map();
  const addToken = (raw) => {
    for (const normalized of normalizeDocRefToken(doc.relativePath, raw)) {
      if (!matched.has(normalized)) matched.set(normalized, raw.trim().replace(/\\/g, "/"));
    }
  };
  for (const match of inlineOnly.matchAll(/`([^`\r\n]+)`/g)) {
    const token = match[1].trim();
    if (!token) continue;
    if (/\s/.test(token)) {
      const normalizedCandidates = normalizeDocRefToken(doc.relativePath, token);
      if (!normalizedCandidates.some((candidate) => changedMap.has(candidate))) continue;
    }
    addToken(token);
  }
  for (const match of inlineOnly.matchAll(/\bnode\s+([A-Za-z0-9_./-]+\.(?:mjs|cjs|js))\b/g)) {
    addToken(match[1]);
  }
  for (const link of extractMarkdownLinks(inlineOnly)) {
    addToken(link);
  }
  return matched;
}

export function runDoctor(inputRoot, options = {}) {
  const repoRoot = resolveProjectRoot(inputRoot);
  const documents = options.documents || collectMarkdown(repoRoot);
  const selfMode = options.selfMode ?? isProtocolRepo(repoRoot);
  const checkPaths = Boolean(options.forcePaths) || hasRealProjectMarker(repoRoot);
  const packageScripts = readPackageScripts(repoRoot);
  const hotDocs = documents.filter((doc) => isHotDocument(doc.relativePath));
  const issues = [];
  const issueLevel = options.issueLevel || "warning";
  const wantChanged = Boolean(options.changed) || (options.base !== undefined && options.base !== null);
  const changedState = wantChanged ? collectChangedDeletions(repoRoot, options.base) : null;
  const changedMap = new Map((changedState?.entries || []).map((entry) => [entry.oldPath, entry]));

  if (changedState?.base_error) {
    issues.push({
      level: issueLevel,
      code: "invalid-changed-base",
      message: changedState.base_error,
      file: null,
    });
  }

  for (const doc of hotDocs) {
    const staleChangedReported = new Set();

    // 0. When --changed is enabled, cross-check deleted/renamed old paths first
    if (changedMap.size > 0) {
      const refTokens = collectReferencedTokensForChanged(doc, changedMap);
      for (const [normalizedRef, rawRef] of refTokens.entries()) {
        const entry = changedMap.get(normalizedRef);
        if (!entry || staleChangedReported.has(entry.oldPath)) continue;
        if (pathExistsFromRootOrDoc(repoRoot, doc.relativePath, rawRef)) continue;
        staleChangedReported.add(entry.oldPath);
        const detail = entry.status === "R" && entry.newPath
          ? `renamed to '${entry.newPath}'`
          : "deleted in Git diff";
        issues.push({
          level: issueLevel,
          code: "stale-changed-ref",
          message: `Referenced path '${rawRef}' was ${detail} (update or remove reference)`,
          file: doc.relativePath,
        });
      }
    }

    // 1. Verify npm run <script> references against package.json scripts
    if (packageScripts !== null) {
      const seenScripts = new Set();
      for (const match of doc.text.matchAll(/\bnpm\s+run\s+([A-Za-z0-9:._-]+)/g)) {
        const scriptName = match[1];
        if (seenScripts.has(scriptName)) continue;
        seenScripts.add(scriptName);
        if (!packageScripts.has(scriptName)) {
          issues.push({
            level: issueLevel,
            code: "dead-npm-script",
            message: `Referenced script 'npm run ${scriptName}' does not exist in package.json`,
            file: doc.relativePath,
          });
        }
      }
    }

    // 2. Verify node <script.mjs|.cjs|.js> references exist on disk
    const seenNodeScripts = new Set();
    for (const match of doc.text.matchAll(/\bnode\s+([A-Za-z0-9_./-]+\.(?:mjs|cjs|js))\b/g)) {
      const scriptPath = match[1].replace(/\\/g, "/");
      if (scriptPath.includes("path/to/") || scriptPath.startsWith("node_modules/")) continue;
      if (seenNodeScripts.has(scriptPath)) continue;
      seenNodeScripts.add(scriptPath);
      const normalizedCandidates = normalizeDocRefToken(doc.relativePath, scriptPath);
      if (normalizedCandidates.some((c) => staleChangedReported.has(c))) continue;
      if (!pathExistsFromRootOrDoc(repoRoot, doc.relativePath, scriptPath)) {
        issues.push({
          level: issueLevel,
          code: "dead-node-script",
          message: `Referenced Node script '${scriptPath}' does not exist`,
          file: doc.relativePath,
        });
      }
    }

    // 3. Verify inline backticked repository paths (outside fenced code blocks)
    if (checkPaths) {
      const inlineOnly = stripFencedBlocks(doc.text);
      const seenPaths = new Set();
      for (const match of inlineOnly.matchAll(/`([^`\r\n]+)`/g)) {
        const candidate = match[1].trim();
        if (!isCandidateRepoPath(candidate)) continue;
        if (selfMode && (PROTOCOL_CONCEPT_REFS.has(candidate) || PROTOCOL_CONCEPT_REFS.has(candidate.replace(/\/+$/, "")))) {
          continue;
        }
        const normalizedCandidates = normalizeDocRefToken(doc.relativePath, candidate);
        if (normalizedCandidates.some((c) => staleChangedReported.has(c))) continue;
        if (seenPaths.has(candidate)) continue;
        seenPaths.add(candidate);
        if (!pathExistsFromRootOrDoc(repoRoot, doc.relativePath, candidate)) {
          issues.push({
            level: issueLevel,
            code: "dead-path-ref",
            message: `Referenced path '${candidate}' does not exist (stale or renamed?)`,
            file: doc.relativePath,
          });
        }
      }
    }
  }

  const result = {
    repo: slash(path.resolve(repoRoot)),
    ok: issues.length === 0,
    checked_files: hotDocs.length,
    checked_paths: checkPaths,
    issues,
  };
  if (changedState) {
    result.changed = {
      enabled: true,
      git_available: changedState.git_available,
      base: changedState.base,
      base_error: changedState.base_error,
      deleted_or_renamed: changedState.entries.length,
    };
  }
  return result;
}
