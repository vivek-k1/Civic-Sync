"use client";

import { motion, AnimatePresence } from "framer-motion";
import { BadgeCheck, Network, Sparkles } from "lucide-react";
import type { PersonaBrief, Citation, AgentPersona } from "@/lib/types";
import { segmentContent } from "@/lib/citations";
import { CitationPill } from "@/components/workspace/CitationPill";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn, stripMarkdown } from "@/lib/utils";

function PeerVerifiedTag({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-emerald/30 bg-emerald-soft px-2 py-0.5 font-mono text-[10px] font-medium text-emerald-ink",
        className
      )}
      title="Drafted by Haiku, independently confirmed by Sonnet against the grounded dock."
    >
      <BadgeCheck className="h-3 w-3" />
      Verified
    </span>
  );
}

const HEADER_COLORS: Record<AgentPersona["color"], string> = {
  statute: "text-cyan-ink border-cyan/20",
  prosecution: "text-rose-ink border-rose/20",
  defence: "text-emerald-ink border-emerald/20",
  bench: "text-amber-ink border-amber/20",
  titanium: "text-lavender-ink border-lavender/20",
};

function GroundedText({ content, citations }: { content: string; citations: Citation[] }) {
  const index = new Map(citations.map((c) => [`${c.kind}:${c.ref}`, c]));
  const clean = stripMarkdown(content);
  return (
    <>
      {clean
        .split(/\n+/)
        .filter((line) => line.trim())
        .map((line, lIndex) => (
          <p
            key={lIndex}
            className="text-sm leading-relaxed text-slate-700 [&:not(:first-child)]:mt-2"
          >
            {segmentContent(line).map((segment, sIndex) => {
              if (segment.type === "text") {
                return <span key={sIndex}>{stripMarkdown(segment.value)}</span>;
              }
              const resolved = index.get(`${segment.kind}:${segment.ref}`);
              // Only dock-validated citations become pills; anything else is plain label.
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
    </>
  );
}

interface SynthesisPanelProps {
  briefs: PersonaBrief[];
  expectedCount: number;
  synthesis: string;
  synthesisCitations: Citation[];
  synthesisStreaming: boolean;
  synthesisPeerVerified?: boolean;
}

export function SynthesisPanel({
  briefs,
  expectedCount,
  synthesis,
  synthesisCitations,
  synthesisStreaming,
  synthesisPeerVerified = false,
}: SynthesisPanelProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <AnimatePresence initial={false}>
          {briefs.map((brief) => (
            <motion.div
              key={brief.personaId}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.35 }}
            >
              <Card className={cn("h-full border", HEADER_COLORS[brief.color].split(" ")[1])}>
                <CardHeader className="pb-2">
                  <CardTitle
                    className={cn(
                      "flex flex-wrap items-center gap-2 text-sm",
                      HEADER_COLORS[brief.color].split(" ")[0]
                    )}
                  >
                    {brief.personaLabel}
                    {brief.peerVerified && <PeerVerifiedTag />}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <GroundedText content={brief.content} citations={brief.citations} />
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </AnimatePresence>

        {Array.from({ length: Math.max(0, expectedCount - briefs.length) }).map((_, i) => (
          <div
            key={`pending_${i}`}
            className="flex min-h-[140px] items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-white shadow-soft"
          >
            <span className="flex items-center gap-2 font-mono text-xs text-slate-400">
              <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-lavender" />
              persona deliberating…
            </span>
          </div>
        ))}
      </div>

      {(synthesis || synthesisStreaming) && (
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="border-amber/20">
            <CardHeader className="pb-2">
              <CardTitle className="flex flex-wrap items-center gap-2 text-sm text-amber-ink">
                <Network className="h-4 w-4" />
                Master Synthesizer · Cross-Verified Overview
                {!synthesisStreaming && synthesisPeerVerified && <PeerVerifiedTag />}
                {synthesisStreaming && (
                  <span className="ml-auto flex items-center gap-1.5 font-mono text-[11px] font-normal text-slate-400">
                    <Sparkles className="h-3 w-3 animate-pulse-soft" />
                    synthesizing…
                  </span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <GroundedText content={synthesis} citations={synthesisCitations} />
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
