"use client";

import { Check, FileText } from "lucide-react";
import { cn } from "@/lib/utils";

interface CitationPillProps {
  kind: "kanoon" | "document";
  refId: string;
  label: string;
  validated: boolean;
  url?: string;
}

/**
 * Dock citation pills — only rendered for dock/document-validated refs.
 * Callers should demote off-dock markers to plain text instead of passing validated=false.
 */
export function CitationPill({ kind, refId, label, validated, url }: CitationPillProps) {
  const baseClasses =
    "mx-0.5 inline-flex max-w-full items-center gap-1 rounded-full border px-2 py-0.5 align-middle font-mono text-[11px] leading-tight transition-colors";

  if (!validated) {
    return <span>{label}</span>;
  }

  if (kind === "kanoon") {
    return (
      <a
        href={url ?? `https://indiankanoon.org/doc/${refId}/`}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          baseClasses,
          "border-emerald/30 bg-emerald-soft text-emerald-ink hover:border-emerald/60"
        )}
        title={`Dock citation — verified Indian Kanoon record · docid=${refId}`}
      >
        <Check className="h-3 w-3 shrink-0" />
        <span className="truncate">{label}</span>
        <span className="shrink-0 opacity-70">· dock</span>
      </a>
    );
  }

  return (
    <span
      className={cn(baseClasses, "border-cyan/30 bg-cyan-soft text-cyan-ink")}
      title={`Grounded in uploaded document chunk ${refId}`}
    >
      <FileText className="h-3 w-3 shrink-0" />
      <span className="truncate">{label}</span>
      <span className="shrink-0 opacity-70">· doc</span>
    </span>
  );
}
