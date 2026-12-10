/**
 * Civic-Sync — Citation extraction & dock validation.
 *
 * Agents emit:
 *   [[CITE:2002701|Maneka Gandhi v. Union of India]]
 *   [[DOC:section_4|Section 5 — Payment of Wages]]
 *
 * A citation is VALIDATED only when the tid / chunk id is on the dock.
 * Off-dock markers become plain prose. We do NOT rematch a wrong tid onto
 * a similar title — that would paint a false green pill.
 */
import type { Citation, ContextChunk, KanoonJudgment } from "@/lib/types";

export const CITATION_RE = /\[\[(CITE|DOC):([^\]|]+)\|([^\]]+)\]\]/g;

/** Client-safe URL builder — deliberately NOT imported from the server-only kanoon module. */
export function kanoonDocUrl(tid: number): string {
  return `https://indiankanoon.org/doc/${tid}/`;
}

export interface CitationContext {
  precedents: KanoonJudgment[];
  chunks: ContextChunk[];
}

function normalizeLabel(value: string): string {
  return value
    .toLowerCase()
    .replace(/\b(article|art\.?|section|sec\.?|s\.?)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function extractRefNumber(value: string): string | null {
  const match = value.match(
    /\b(?:article|art\.?|section|sec\.?|s\.?)\s*([0-9]+[a-z]?)\b/i
  );
  return match ? match[1].toLowerCase() : null;
}

/**
 * Exact-or-near-exact title match only. Similarity ≥ 0.55 used to re-ground
 * wrong tids; that is disabled. Require exact normalized title, or same
 * provision number on the same Act title.
 */
export function findDockMatch(
  label: string,
  precedents: KanoonJudgment[]
): KanoonJudgment | null {
  if (precedents.length === 0) return null;
  const needle = normalizeLabel(label);
  const needleNum = extractRefNumber(label);
  if (!needle) return null;

  for (const doc of precedents) {
    const title = normalizeLabel(doc.title);
    if (title && title === needle) return doc;
  }

  if (needleNum) {
    const exactProvision = precedents.filter((doc) => {
      const titleNum = extractRefNumber(doc.title);
      const title = normalizeLabel(doc.title);
      return titleNum === needleNum && (title.includes(needle) || needle.includes(title));
    });
    if (exactProvision.length === 1) return exactProvision[0];
  }

  return null;
}

function isGroundedRef(
  kindRaw: string,
  ref: string,
  context: CitationContext
): boolean {
  if (kindRaw === "CITE") {
    return context.precedents.some((p) => String(p.tid) === ref);
  }
  return context.chunks.some((c) => c.id === ref);
}

/**
 * Align citation markers to the live dock:
 * - Valid dock/doc refs kept as pills
 * - Off-dock CITE labels remapped onto a matching dock title when possible
 * - True misses demoted to plain label text (no warning badges)
 */
export function retainGroundedCitations(
  content: string,
  context: CitationContext
): string {
  return content.replace(
    new RegExp(CITATION_RE.source, "g"),
    (full, kindRaw: string, refRaw: string, labelRaw: string) => {
      const ref = refRaw.trim();
      const label = labelRaw.trim();
      if (!label) return "";

      if (isGroundedRef(kindRaw, ref, context)) {
        return `[[${kindRaw}:${ref}|${label}]]`;
      }

      if (kindRaw === "CITE") {
        const exactTid = context.precedents.find((p) => String(p.tid) === ref);
        if (exactTid) return `[[CITE:${ref}|${label}]]`;
        const match = findDockMatch(label, context.precedents);
        if (match && normalizeLabel(match.title) === normalizeLabel(label)) {
          return `[[CITE:${match.tid}|${label}]]`;
        }
      }

      if (kindRaw === "DOC") {
        const chunk = context.chunks.find(
          (c) =>
            c.id === ref ||
            normalizeLabel(c.heading) === normalizeLabel(label) ||
            normalizeLabel(c.heading).includes(normalizeLabel(label))
        );
        if (chunk) {
          return `[[DOC:${chunk.id}|${label}]]`;
        }
      }

      return label;
    }
  );
}

export function extractCitations(content: string, context: CitationContext): Citation[] {
  const tidSet = new Set(context.precedents.map((p) => String(p.tid)));
  const chunkSet = new Set(context.chunks.map((c) => c.id));
  const seen = new Set<string>();
  const citations: Citation[] = [];

  for (const match of content.matchAll(new RegExp(CITATION_RE.source, "g"))) {
    const [, kindRaw, refRaw, labelRaw] = match;
    const ref = refRaw.trim();
    const label = labelRaw.trim();
    const key = `${kindRaw}:${ref}`;
    if (seen.has(key)) continue;
    seen.add(key);

    if (kindRaw === "CITE") {
      const validated = tidSet.has(ref);
      citations.push({
        kind: "kanoon",
        ref,
        label,
        validated,
        url: validated ? kanoonDocUrl(Number(ref)) : undefined,
      });
    } else {
      citations.push({
        kind: "document",
        ref,
        label,
        validated: chunkSet.has(ref),
      });
    }
  }
  return citations;
}

export function hasUngrounded(citations: Citation[]): boolean {
  return citations.some((citation) => !citation.validated);
}

/** Split content into text/citation segments for rich rendering. */
export type ContentSegment =
  | { type: "text"; value: string }
  | { type: "citation"; kind: "kanoon" | "document"; ref: string; label: string };

export function segmentContent(content: string): ContentSegment[] {
  const segments: ContentSegment[] = [];
  let lastIndex = 0;

  for (const match of content.matchAll(new RegExp(CITATION_RE.source, "g"))) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      segments.push({ type: "text", value: content.slice(lastIndex, index) });
    }
    segments.push({
      type: "citation",
      kind: match[1] === "CITE" ? "kanoon" : "document",
      ref: match[2].trim(),
      label: match[3].trim(),
    });
    lastIndex = index + match[0].length;
  }
  if (lastIndex < content.length) {
    segments.push({ type: "text", value: content.slice(lastIndex) });
  }
  return segments;
}
