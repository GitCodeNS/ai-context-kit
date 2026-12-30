import path from "node:path";
import { readRegularFileBounded, resolveProjectRoot, slash, walkFiles } from "./core.mjs";

export const DEFAULT_MAP_MAX_BYTES = 8192;
export const HARD_MAP_MAX_BYTES = 65536;
export const DEFAULT_MAP_MAX_FILES = 200;
export const HARD_MAP_MAX_FILES = 1000;
const PER_FILE_MAX_BYTES = 128 * 1024;
const MAX_SYMBOLS_PER_FILE = 12;

const SOURCE_EXTENSIONS = new Set([".mjs", ".cjs", ".js", ".ts", ".tsx", ".jsx", ".py", ".go", ".rs"]);
const IGNORED_DIRS = [
  ".git", "node_modules", "dist", "build", "coverage",
  ".next", ".venv", "venv", "__pycache__", "target",
];

function isMappableSourceFile(relativePath) {
  const lower = relativePath.toLowerCase();
  if (lower.endsWith(".min.js") || lower.endsWith(".min.mjs") || lower.endsWith(".d.ts")) return false;
  return SOURCE_EXTENSIONS.has(path.posix.extname(lower));
}

function clampPositiveInt(value, fallback, hardMax) {
  if (value === undefined || value === null) return fallback;
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`Expected a positive integer, got '${value}'`);
  }
  return Math.min(value, hardMax);
}

function extractSymbolsForFile(relativePath, text) {
  const ext = path.posix.extname(relativePath).toLowerCase();
  const symbols = [];
  const seen = new Set();
  const add = (name) => {
    const clean = String(name || "").trim();
    if (!clean || seen.has(clean)) return;
    seen.add(clean);
    symbols.push(clean);
  };

  if ([".mjs", ".cjs", ".js", ".ts", ".tsx", ".jsx"].includes(ext)) {
    for (const match of text.matchAll(/^export\s+(?:default\s+)?(?:async\s+)?(?:function\*?|class|const|let|var|interface|type|enum)\s+([A-Za-z_$][A-Za-z0-9_$]*)/gm)) {
      add(match[1]);
    }
    for (const match of text.matchAll(/^export\s*\{([^}]+)\}(?!\s*from\b)/gm)) {
      for (const part of match[1].split(",")) {
        const cleaned = part.trim().split(/\s+as\s+/i).pop();
        if (cleaned && /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(cleaned)) add(cleaned);
      }
    }
    for (const match of text.matchAll(/^exports\.([A-Za-z_$][A-Za-z0-9_$]*)\s*=/gm)) {
      add(match[1]);
    }
  } else if (ext === ".py") {
    for (const match of text.matchAll(/^(?:async\s+)?def\s+([A-Za-z][A-Za-z0-9_]*)\s*\(/gm)) {
      add(match[1]);
    }
    for (const match of text.matchAll(/^class\s+([A-Za-z][A-Za-z0-9_]*)\b/gm)) {
      add(match[1]);
    }
  } else if (ext === ".go") {
    for (const match of text.matchAll(/^func\s+(?:\([^)]+\)\s+)?([A-Z][A-Za-z0-9_]*)\s*\(/gm)) {
      add(match[1]);
    }
    for (const match of text.matchAll(/^type\s+([A-Z][A-Za-z0-9_]*)\s+/gm)) {
      add(match[1]);
    }
  } else if (ext === ".rs") {
    for (const match of text.matchAll(/^pub(?:\([^)]+\))?\s+(?:async\s+|unsafe\s+|const\s+)?(?:fn|struct|enum|trait|type|mod)\s+([A-Za-z_][A-Za-z0-9_]*)/gm)) {
      add(match[1]);
    }
  }

  return symbols;
}

function formatEntryLine(entry) {
  if (!entry.symbols.length) return entry.path;
  const shown = entry.symbols.slice(0, MAX_SYMBOLS_PER_FILE);
  const suffix = entry.truncated_symbols || entry.symbols.length > MAX_SYMBOLS_PER_FILE ? ", ..." : "";
  return `${entry.path}: ${shown.join(", ")}${suffix}`;
}

export function buildRepoMap(inputRoot, options = {}) {
  const repoRoot = resolveProjectRoot(inputRoot);
  const maxBytes = clampPositiveInt(options.maxBytes, DEFAULT_MAP_MAX_BYTES, HARD_MAP_MAX_BYTES);
  const maxFiles = clampPositiveInt(options.maxFiles, DEFAULT_MAP_MAX_FILES, HARD_MAP_MAX_FILES);

  const discovered = walkFiles(repoRoot, { ignored: IGNORED_DIRS });
  const sourceFiles = discovered
    .map((fullPath) => ({ fullPath, relativePath: slash(path.relative(repoRoot, fullPath)) }))
    .filter((item) => isMappableSourceFile(item.relativePath))
    .sort((a, b) => a.relativePath.localeCompare(b.relativePath));

  const scanSlice = sourceFiles.slice(0, maxFiles);
  const entries = [];
  let skippedOversized = 0;

  for (const item of scanSlice) {
    let text;
    try {
      text = readRegularFileBounded(repoRoot, item.fullPath, PER_FILE_MAX_BYTES);
    } catch (error) {
      if (String(error?.message || "").includes("per-file limit")) {
        skippedOversized += 1;
        continue;
      }
      continue;
    }
    const symbols = extractSymbolsForFile(item.relativePath, text);
    entries.push({
      path: item.relativePath,
      symbols: symbols.slice(0, MAX_SYMBOLS_PER_FILE),
      truncated_symbols: symbols.length > MAX_SYMBOLS_PER_FILE,
    });
  }

  return {
    read_only: true,
    repo: slash(path.resolve(repoRoot)),
    heuristic: "regex-top-level-exports",
    max_bytes: maxBytes,
    max_files: maxFiles,
    total_source_files: sourceFiles.length,
    skipped_oversized: skippedOversized,
    entries,
  };
}

export function formatRepoMapText(mapData) {
  const maxBytes = mapData.max_bytes;
  const lines = [];
  let usedBytes = 0;
  let truncatedByBytes = false;

  const skippedNote = mapData.skipped_oversized > 0 ? `; ${mapData.skipped_oversized} oversized file(s) skipped` : "";
  const reserveFooter = `\n[truncated: showing ${mapData.entries.length} of ${mapData.total_source_files} source files within ${maxBytes} bytes${skippedNote}]\n`;
  const reserveHeader = [
    "# Repository Export Map (read-only stdout; heuristic regex scan)",
    `Root: ${mapData.repo}`,
    `Files: ${mapData.entries.length}/${mapData.total_source_files} | Budget: ${maxBytes} bytes`,
    "",
  ].join("\n") + "\n";

  const baseOverhead = Buffer.byteLength(reserveHeader, "utf8") + Buffer.byteLength(reserveFooter, "utf8");
  if (baseOverhead >= maxBytes) {
    const minimal = `# Repository Export Map (budget ${maxBytes} bytes too small)\n`;
    return {
      text: minimal.slice(0, maxBytes),
      shownFiles: 0,
      truncated: mapData.total_source_files > 0,
    };
  }

  for (const entry of mapData.entries) {
    const line = `${formatEntryLine(entry)}\n`;
    const lineBytes = Buffer.byteLength(line, "utf8");
    if (baseOverhead + usedBytes + lineBytes > maxBytes) {
      truncatedByBytes = true;
      break;
    }
    lines.push(line);
    usedBytes += lineBytes;
  }

  const truncated = truncatedByBytes || mapData.entries.length < mapData.total_source_files || mapData.skipped_oversized > 0;
  const header = [
    "# Repository Export Map (read-only stdout; heuristic regex scan)",
    `Root: ${mapData.repo}`,
    `Files: ${lines.length}/${mapData.total_source_files} | Budget: ${maxBytes} bytes`,
    "",
  ].join("\n") + "\n";
  const footerParts = [];
  if (truncated) {
    footerParts.push(`showing ${lines.length} of ${mapData.total_source_files} source files within ${maxBytes} bytes`);
  }
  if (mapData.skipped_oversized > 0) {
    footerParts.push(`${mapData.skipped_oversized} oversized file(s) skipped`);
  }
  const footer = footerParts.length ? `\n[truncated: ${footerParts.join("; ")}]\n` : "";
  return {
    text: `${header}${lines.join("")}${footer}`,
    shownFiles: lines.length,
    truncated,
  };
}

export function formatRepoMapJson(mapData) {
  const maxBytes = mapData.max_bytes;
  const entries = [];
  let truncatedByBytes = false;

  const buildPayload = (slice, isTruncated) => ({
    read_only: true,
    repo: mapData.repo,
    heuristic: mapData.heuristic,
    max_bytes: maxBytes,
    max_files: mapData.max_files,
    total_source_files: mapData.total_source_files,
    shown_files: slice.length,
    skipped_oversized: mapData.skipped_oversized,
    truncated: isTruncated,
    entries: slice,
  });

  for (const entry of mapData.entries) {
    entries.push(entry);
    const candidate = `${JSON.stringify(buildPayload(entries, true), null, 2)}\n`;
    if (Buffer.byteLength(candidate, "utf8") > maxBytes) {
      entries.pop();
      truncatedByBytes = true;
      break;
    }
  }

  const truncated = truncatedByBytes || entries.length < mapData.total_source_files || mapData.skipped_oversized > 0;
  const pretty = `${JSON.stringify(buildPayload(entries, truncated), null, 2)}\n`;
  if (Buffer.byteLength(pretty, "utf8") <= maxBytes) return pretty;
  const compact = `${JSON.stringify(buildPayload(entries, truncated))}\n`;
  const compactBytes = Buffer.byteLength(compact, "utf8");
  if (compactBytes > maxBytes) {
    throw new Error(`Budget --max-bytes ${maxBytes} is too small for JSON output (minimum ${compactBytes} bytes).`);
  }
  return compact;
}
