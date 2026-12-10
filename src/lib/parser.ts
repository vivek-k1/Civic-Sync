/**
 * CivicSync V4 — Hierarchical policy parser.
 *
 * Parses raw statute / policy text into a Chapter → Section → Clause tree and
 * flattens it into retrieval chunks where every child node explicitly inherits
 * its parent scope, preserving structural logic for grounded retrieval.
 *
 * Pure TypeScript — safe on both server and client (uploaded documents are
 * parsed in-browser and shipped as ephemeral chunks; nothing persists).
 */
import type { ContextChunk, PolicyLevel } from "@/lib/types";

export interface PolicyNode {
  id: string;
  level: PolicyLevel;
  /** Structural label, e.g. "Chapter II", "Section 5", "Clause (2)(a)" */
  label: string;
  /** Heading text, e.g. "Payment of Wages" */
  title: string;
  /** Body lines belonging directly to this node */
  lines: string[];
  children: PolicyNode[];
}

const CHAPTER_RE =
  /^\s*(CHAPTER|Chapter|PART|Part)\s+([IVXLCDM]+|\d+[A-Z]?)\s*[-–—.:]?\s*(.*)$/;

// "Section 5. Title" | "Sec. 5: Title" | "5. Title" (heading-style numbered line)
const SECTION_RE =
  /^\s*(?:(?:Section|Sec\.?|Article|Art\.?|Regulation|Rule)\s+)(\d+[A-Z]?)\s*[-–—.:]?\s*(.*)$/i;
const BARE_SECTION_RE = /^\s*(\d{1,3}[A-Z]?)\.\s+([A-Z][^.]{2,120})\.?\s*$/;

// "(a) text" | "(2) text" | "(iv) text"
const CLAUSE_RE = /^\s*\((\d+|[a-z]{1,4}|[ivxl]{1,6})\)\s*(.+)$/;

const MAX_CHUNK_CHARS = 1400;
const CHUNK_OVERLAP_CHARS = 180;

let nodeCounter = 0;
function nextId(level: PolicyLevel): string {
  nodeCounter += 1;
  return `${level}_${nodeCounter.toString(36)}`;
}

function makeNode(level: PolicyLevel, label: string, title: string): PolicyNode {
  return { id: nextId(level), level, label, title, lines: [], children: [] };
}

/**
 * Parse raw policy text into a hierarchical document tree.
 */
export function parsePolicy(rawText: string, documentTitle = "Uploaded Policy"): PolicyNode {
  nodeCounter = 0;
  const root = makeNode("document", documentTitle, documentTitle);

  let currentChapter: PolicyNode | null = null;
  let currentSection: PolicyNode | null = null;
  let currentClause: PolicyNode | null = null;

  const lines = rawText.replace(/\r\n/g, "\n").split("\n");

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const chapterMatch = line.match(CHAPTER_RE);
    if (chapterMatch) {
      currentChapter = makeNode(
        "chapter",
        `${chapterMatch[1]} ${chapterMatch[2]}`,
        chapterMatch[3].trim() || `${chapterMatch[1]} ${chapterMatch[2]}`
      );
      root.children.push(currentChapter);
      currentSection = null;
      currentClause = null;
      continue;
    }

    const sectionMatch = line.match(SECTION_RE) ?? line.match(BARE_SECTION_RE);
    if (sectionMatch) {
      currentSection = makeNode(
        "section",
        `Section ${sectionMatch[1]}`,
        sectionMatch[2].trim() || `Section ${sectionMatch[1]}`
      );
      (currentChapter ?? root).children.push(currentSection);
      currentClause = null;
      continue;
    }

    const clauseMatch = line.match(CLAUSE_RE);
    if (clauseMatch && currentSection) {
      currentClause = makeNode("clause", `Clause (${clauseMatch[1]})`, "");
      currentClause.lines.push(clauseMatch[2].trim());
      currentSection.children.push(currentClause);
      continue;
    }

    // Continuation text attaches to the deepest open node.
    const target = currentClause ?? currentSection ?? currentChapter ?? root;
    target.lines.push(line);
  }

  return root;
}

function scopeLabel(node: PolicyNode): string {
  return node.title && node.title !== node.label
    ? `${node.label} — ${node.title}`
    : node.label;
}

function ownText(node: PolicyNode): string {
  return node.lines.join(" ").replace(/\s+/g, " ").trim();
}

function splitLong(text: string): string[] {
  if (text.length <= MAX_CHUNK_CHARS) return [text];
  const parts: string[] = [];
  let start = 0;
  while (start < text.length) {
    let end = Math.min(start + MAX_CHUNK_CHARS, text.length);
    if (end < text.length) {
      const lastBreak = text.lastIndexOf(". ", end);
      if (lastBreak > start + MAX_CHUNK_CHARS * 0.5) end = lastBreak + 1;
    }
    parts.push(text.slice(start, end).trim());
    if (end >= text.length) break;
    start = Math.max(end - CHUNK_OVERLAP_CHARS, start + 1);
  }
  return parts.filter(Boolean);
}

/**
 * Flatten the tree into retrieval chunks. Every chunk text is prefixed with
 * its full inherited ancestor scope so structural context survives retrieval.
 */
export function flattenToChunks(root: PolicyNode): ContextChunk[] {
  const chunks: ContextChunk[] = [];

  function walk(node: PolicyNode, ancestors: PolicyNode[]) {
    const raw = ownText(node);
    if (raw) {
      const path = [...ancestors, node]
        .filter((n) => n.level !== "document")
        .map(scopeLabel);
      const contextPrefix = path.length ? `[${path.join(" › ")}] ` : "";
      const pieces = splitLong(raw);
      pieces.forEach((piece, index) => {
        chunks.push({
          id: pieces.length > 1 ? `${node.id}_p${index + 1}` : node.id,
          level: node.level,
          path,
          heading: path[path.length - 1] ?? root.title,
          text: `${contextPrefix}${piece}`,
          rawText: piece,
        });
      });
    }
    for (const child of node.children) walk(child, [...ancestors, node]);
  }

  walk(root, []);
  return chunks;
}

/** One-shot convenience: raw text → hierarchical context chunks. */
export function parseToChunks(rawText: string, documentTitle?: string): ContextChunk[] {
  return flattenToChunks(parsePolicy(rawText, documentTitle));
}
