"use client";

import { motion } from "framer-motion";
import { ExternalLink, Database, DatabaseZap, FileWarning, BookMarked, Gavel } from "lucide-react";
import type { KanoonJudgment } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { tierLabel } from "@/lib/authority";

interface PrecedentDockProps {
  precedents: KanoonJudgment[];
  grounded: boolean;
  query: string | null;
  loading: boolean;
}

function DocRow({
  doc,
  index,
  tone,
}: {
  doc: KanoonJudgment;
  index: number;
  tone: "statute" | "judgment";
}) {
  return (
    <motion.a
      key={doc.tid}
      href={doc.url}
      target="_blank"
      rel="noopener noreferrer"
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.04 }}
      className={
        tone === "statute"
          ? "group block rounded-2xl border border-cyan/20 bg-cyan-soft/30 p-3 transition-colors hover:border-cyan/40 hover:bg-cyan-soft/50"
          : "group block rounded-2xl border border-slate-100 bg-slate-50/60 p-3 transition-colors hover:border-emerald/30 hover:bg-emerald-soft/40"
      }
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold leading-snug text-neutral-950 group-hover:text-neutral-900">
          {doc.title}
        </p>
        <ExternalLink
          className={
            tone === "statute"
              ? "mt-0.5 h-3 w-3 shrink-0 text-slate-300 group-hover:text-cyan-ink"
              : "mt-0.5 h-3 w-3 shrink-0 text-slate-300 group-hover:text-emerald-ink"
          }
        />
      </div>
      <p className="mt-1 font-mono text-[10px] text-slate-400">
        {doc.court}
        {doc.date ? ` · ${doc.date}` : ""} · docid={doc.tid}
      </p>
      {doc.tier && (
        <p className="mt-1 font-mono text-[10px] uppercase tracking-wide text-slate-400">
          {tierLabel(doc.tier)}
          {doc.stateMatch ? " · fact-state" : ""}
        </p>
      )}
      {doc.snippet && (
        <p className="mt-1.5 line-clamp-2 text-[11px] leading-snug text-slate-500">
          {doc.snippet}
        </p>
      )}
    </motion.a>
  );
}

export function PrecedentDock({ precedents, grounded, query, loading }: PrecedentDockProps) {
  const statutes = precedents.filter((p) => p.kind === "statute");
  const judgments = precedents.filter((p) => p.kind !== "statute");

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm">
          {grounded ? (
            <DatabaseZap className="h-4 w-4 text-emerald-ink" />
          ) : (
            <Database className="h-4 w-4 text-slate-400" />
          )}
          Legal Grounding Dock
          <Badge variant={grounded ? "defence" : "outline"} className="ml-auto">
            {loading
              ? "grounding…"
              : grounded
                ? `${statutes.length} statute · ${judgments.length} case`
                : "ungrounded"}
          </Badge>
        </CardTitle>
        {query && (
          <p className="line-clamp-2 font-mono text-[11px] text-slate-400" title={query}>
            query: {query}
          </p>
        )}
      </CardHeader>
      <CardContent className="max-h-[420px] space-y-4 overflow-y-auto pr-2">
        {loading && (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-16 animate-pulse-soft rounded-2xl bg-slate-100" />
            ))}
          </div>
        )}

        {!loading && precedents.length === 0 && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber/30 bg-amber-soft p-3 text-xs text-amber-ink">
            <FileWarning className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              No live Acts, sections, or precedents docked. Agents will not cite statutory law or
              case law this session — no mock records will be substituted.
            </span>
          </div>
        )}

        {!loading && statutes.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-cyan-ink">
              <BookMarked className="h-3.5 w-3.5" />
              Acts &amp; sections
              <span className="font-mono font-normal text-slate-400">({statutes.length})</span>
            </div>
            {statutes.map((doc, index) => (
              <DocRow key={`s-${doc.tid}`} doc={doc} index={index} tone="statute" />
            ))}
          </div>
        )}

        {!loading && judgments.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-ink">
              <Gavel className="h-3.5 w-3.5" />
              Case law
              <span className="font-mono font-normal text-slate-400">({judgments.length})</span>
            </div>
            {judgments.map((doc, index) => (
              <DocRow key={`j-${doc.tid}`} doc={doc} index={index} tone="judgment" />
            ))}
          </div>
        )}

        {!loading && precedents.length > 0 && statutes.length === 0 && (
          <p className="rounded-xl border border-amber/20 bg-amber-soft/50 px-3 py-2 text-[11px] text-amber-ink">
            Statute search returned no live Act/section docs this session. Agents may only cite the
            case-law entries below — they must not invent section text.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
