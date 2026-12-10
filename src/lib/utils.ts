import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Compact stable-ish id generator (client + server safe, no crypto dependency). */
export function uid(prefix = "id"): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Strip HTML tags + collapse whitespace (used on Kanoon headline snippets). */
export function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Remove raw Markdown markers the model sometimes emits (**, *, #, `, etc.)
 * while preserving CivicSync citation tokens [[CITE:...]] / [[DOC:...]].
 */
export function stripMarkdown(text: string): string {
  const cites: string[] = [];
  let s = text.replace(/\[\[(CITE|DOC):[^\]]+\]\]/g, (match) => {
    cites.push(match);
    return `\uE000${cites.length - 1}\uE001`;
  });

  s = s
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/```[\s\S]*?```/g, (block) =>
      block.replace(/```(?:\w+)?\n?/g, "").replace(/```$/g, "")
    )
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/\*([^*\n]+)\*/g, "$1")
    .replace(/_([^_\n]+)_/g, "$1")
    .replace(/~~([^~]+)~~/g, "$1")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
    .replace(/^\s*[-*+]\s+/gm, "")
    // Redundant title lines the model often prepends (UI already labels the persona)
    .replace(/^[^\n]*PERSPECTIVE(?:\s+BRIEF)?[^\n]*\n+/i, "")
    .replace(/\*{1,}/g, "")
    .replace(/_{2,}/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return s.replace(/\uE000(\d+)\uE001/g, (_m, i) => cites[Number(i)] ?? "");
}
