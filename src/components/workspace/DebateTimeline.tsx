"use client";

import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BadgeCheck, Gavel, MessagesSquare } from "lucide-react";
import type { TranscriptTurn, Citation, AgentPersona } from "@/lib/types";
import { segmentContent } from "@/lib/citations";
import { CitationPill } from "@/components/workspace/CitationPill";
import { Badge } from "@/components/ui/badge";
import { cn, stripMarkdown } from "@/lib/utils";

const COLOR_TRACKS: Record<
  AgentPersona["color"],
  { border: string; header: string; dot: string; bg: string }
> = {
  statute: {
    border: "border-cyan/20",
    header: "text-cyan-ink",
    dot: "bg-cyan",
    bg: "bg-cyan-soft/40",
  },
  prosecution: {
    border: "border-rose/20",
    header: "text-rose-ink",
    dot: "bg-rose",
    bg: "bg-rose-soft/40",
  },
  defence: {
    border: "border-emerald/20",
    header: "text-emerald-ink",
    dot: "bg-emerald",
    bg: "bg-emerald-soft/40",
  },
  bench: {
    border: "border-amber/20",
    header: "text-amber-ink",
    dot: "bg-amber",
    bg: "bg-amber-soft/40",
  },
  titanium: {
    border: "border-slate-200",
    header: "text-slate-700",
    dot: "bg-slate-400",
    bg: "bg-slate-50",
  },
};

function TurnContent({ content, citations }: { content: string; citations: Citation[] }) {
  const citationIndex = new Map(citations.map((c) => [`${c.kind}:${c.ref}`, c]));
  const paragraphs = stripMarkdown(content)
    .split(/\n{2,}/)
    .filter((p) => p.trim());

  return (
    <div className="space-y-3">
      {paragraphs.map((paragraph, pIndex) => (
        <p key={pIndex} className="text-sm leading-relaxed text-slate-700">
          {segmentContent(paragraph).map((segment, sIndex) => {
            if (segment.type === "text") {
              return <span key={sIndex}>{stripMarkdown(segment.value)}</span>;
            }
            const kindKey = segment.kind === "kanoon" ? "kanoon" : "document";
            const resolved = citationIndex.get(`${kindKey}:${segment.ref}`);
            if (!resolved?.validated) {
              return <span key={sIndex}>{segment.label}</span>;
            }
            return (
              <CitationPill
                key={sIndex}
                kind={segment.kind}
                refId={segment.ref}
                label={segment.label}
                validated
                url={resolved.url}
              />
            );
          })}
        </p>
      ))}
    </div>
  );
}

export function DebateTimeline({ transcript }: { transcript: TranscriptTurn[] }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const lastTurn = transcript[transcript.length - 1];

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
  }, [transcript.length, lastTurn?.content.length]);

  if (transcript.length === 0) {
    return (
      <div className="flex h-[min(52vh,420px)] flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-slate-200 bg-white text-center shadow-soft">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50">
          <Gavel className="h-6 w-6 text-slate-300" />
        </div>
        <p className="max-w-xs text-sm text-slate-400">
          No arguments yet. Deliver a turn below — the exchange between both sides will appear
          here.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-[min(52vh,480px)] flex-col overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-soft">
      <div className="flex shrink-0 items-center gap-2 border-b border-slate-100 px-4 py-3">
        <MessagesSquare className="h-4 w-4 text-slate-500" />
        <h3 className="text-sm font-bold text-neutral-950">Arguments delivered</h3>
        <Badge variant="titanium" className="ml-auto font-mono">
          {transcript.length} turn{transcript.length === 1 ? "" : "s"}
        </Badge>
      </div>

      <div
        ref={scrollRef}
        className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4"
      >
        <AnimatePresence initial={false}>
          {transcript.map((turn) => {
            const track = COLOR_TRACKS[turn.color];
            return (
              <motion.article
                key={turn.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                className={cn(
                  "rounded-3xl border bg-white p-5 shadow-soft",
                  track.border,
                  track.bg
                )}
              >
                <header className="mb-3 flex flex-wrap items-center gap-2">
                  <span className={cn("h-2 w-2 rounded-full", track.dot)} />
                  <span className={cn("text-sm font-semibold", track.header)}>
                    {turn.personaLabel}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    Round {turn.round}
                  </span>
                  {turn.streaming && (
                    <span className="ml-auto flex items-center gap-1.5 font-mono text-[11px] text-slate-400">
                      <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-emerald" />
                      arguing…
                    </span>
                  )}
                  {!turn.streaming && (
                    <span className="ml-auto flex flex-wrap items-center justify-end gap-2">
                      {turn.peerVerified && (
                        <span
                          className="inline-flex items-center gap-1 rounded-full border border-emerald/30 bg-emerald-soft px-2 py-0.5 font-mono text-[10px] font-medium text-emerald-ink"
                          title="Drafted by Haiku, independently confirmed by Sonnet against the grounded dock."
                        >
                          <BadgeCheck className="h-3 w-3" />
                          Verified
                        </span>
                      )}
                      {turn.hasUngroundedCitations && (
                        <span className="font-mono text-[11px] text-amber-ink">
                          ⚠ contains ungrounded reference
                        </span>
                      )}
                    </span>
                  )}
                </header>
                <TurnContent content={turn.content} citations={turn.citations} />
              </motion.article>
            );
          })}
        </AnimatePresence>
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
