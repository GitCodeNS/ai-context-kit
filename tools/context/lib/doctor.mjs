import fs from "node:fs";
import path from "node:path";
import {
  PROTOCOL_CONCEPT_REFS, collectMarkdown, isNestedAgentsFile,
  isProtocolRepo, isSafeRelativePath, pathExistsSafe, resolveProjectRoot, slash,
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

export function runDoctor(inputRoot, options = {}) {
  const repoRoot = resolveProjectRoot(inputRoot);
  const documents = options.documents || collectMarkdown(repoRoot);
  const selfMode = options.selfMode ?? isProtocolRepo(repoRoot);
  const checkPaths = Boolean(options.forcePaths) || hasRealProjectMarker(repoRoot);
  const packageScripts = readPackageScripts(repoRoot);
  const hotDocs = documents.filter((doc) => isHotDocument(doc.relativePath));
  const issues = [];

  for (const doc of hotDocs) {
    // 1. Verify npm run <script> references against package.json scripts
    if (packageScripts !== null) {
      const seenScripts = new Set();
      for (const match of doc.text.matchAll(/\bnpm\s+run\s+([A-Za-z0-9:._-]+)/g)) {
        const scriptName = match[1];
        if (seenScripts.has(scriptName)) continue;
        seenScripts.add(scriptName);
        if (!packageScripts.has(scriptName)) {
          issues.push({
            level: options.issueLevel || "warning",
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
      if (!pathExistsFromRootOrDoc(repoRoot, doc.relativePath, scriptPath)) {
        issues.push({
          level: options.issueLevel || "warning",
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
        if (seenPaths.has(candidate)) continue;
        seenPaths.add(candidate);
        if (!pathExistsFromRootOrDoc(repoRoot, doc.relativePath, candidate)) {
          issues.push({
            level: options.issueLevel || "warning",
            code: "dead-path-ref",
            message: `Referenced path '${candidate}' does not exist (stale or renamed?)`,
            file: doc.relativePath,
          });
        }
      }
    }
  }

  return {
    repo: slash(path.resolve(repoRoot)),
    ok: issues.length === 0,
    checked_files: hotDocs.length,
    checked_paths: checkPaths,
    issues,
  };
}
