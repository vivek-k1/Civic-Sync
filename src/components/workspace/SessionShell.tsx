"use client";

import { motion } from "framer-motion";
import { AlertCircle, Cpu, FileDown, FileText, RotateCcw, Upload } from "lucide-react";
import { Navbar } from "@/components/shared/Navbar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { STATUS_LABELS } from "@/hooks/use-session-engine";
import type { useWorkspaceStore } from "@/store/workspace-store";
import { ForumCard } from "@/components/workspace/ForumCard";
import { LimitationStrip } from "@/components/workspace/LimitationStrip";
import { LegalDisclaimer } from "@/components/shared/LegalDisclaimer";

type Store = ReturnType<typeof useWorkspaceStore.getState>;

interface SessionShellProps {
  title: string;
  subtitle: string;
  status: Store["status"];
  errorMessage: string | null;
  running: boolean;
  judging?: boolean;
  hasResults: boolean;
  sessionStarted: boolean;
  onExport: () => void;
  onReset: () => void;
  children: React.ReactNode;
}

export function SessionShell({
  title,
  subtitle,
  status,
  errorMessage,
  running,
  judging,
  hasResults,
  sessionStarted,
  onExport,
  onReset,
  children,
}: SessionShellProps) {
  return (
    <div className="min-h-screen bg-slate-50/60">
      <Navbar />
      <main className="mx-auto max-w-[1500px] px-4 pb-16 pt-24 sm:px-6">
        <div className="mb-8 flex flex-wrap items-center gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-neutral-950 sm:text-3xl">
              {title}
            </h1>
            <p className="mt-1 text-sm text-slate-500 sm:text-base">{subtitle}</p>
          </div>
          <div className="ml-auto flex items-center gap-2.5">
            <Badge
              variant={
                status === "error"
                  ? "prosecution"
                  : status === "complete" || status === "ready"
                    ? "defence"
                    : running
                      ? "bench"
                      : "titanium"
              }
              className="font-mono"
            >
              <Cpu className="h-3 w-3" />
              {STATUS_LABELS[status]}
              {judging ? " · scoring" : ""}
            </Badge>
            {hasResults && (
              <Button size="sm" variant="outline" onClick={onExport}>
                <FileDown className="h-4 w-4" />
                Export Report
              </Button>
            )}
            {sessionStarted && (
              <Button size="sm" variant="ghost" onClick={onReset}>
                <RotateCcw className="h-4 w-4" />
                Reset
              </Button>
            )}
          </div>
        </div>

        {status === "error" && errorMessage && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 flex items-start gap-2.5 rounded-2xl border border-rose/30 bg-rose-soft px-4 py-3 text-sm text-rose-ink"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {errorMessage}
          </motion.div>
        )}

        {children}
      </main>
    </div>
  );
}

interface DocumentAttachProps {
  fileInputRef: React.RefObject<HTMLInputElement>;
  documentTitle: string | null;
  chunkCount: number;
  onUpload: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onRemove: () => void;
}

export function DocumentAttach({
  fileInputRef,
  documentTitle,
  chunkCount,
  onUpload,
  onRemove,
}: DocumentAttachProps) {
  return (
    <>
      <Separator />
      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={fileInputRef}
          type="file"
          accept=".txt,.md,text/plain,text/markdown"
          className="hidden"
          onChange={onUpload}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload className="h-4 w-4" />
          Attach policy document
        </Button>
        {documentTitle ? (
          <span className="flex items-center gap-2 font-mono text-xs text-emerald-ink">
            <FileText className="h-3.5 w-3.5" />
            {documentTitle} · {chunkCount} hierarchical chunks
            <button
              type="button"
              className="text-slate-400 underline-offset-2 hover:text-rose-ink hover:underline"
              onClick={onRemove}
            >
              remove
            </button>
          </span>
        ) : (
          <span className="text-xs text-slate-400">
            Optional — Chapter → Section → Clause, retrieved via Okapi BM25 (k₁=1.2, b=0.75).
          </span>
        )}
      </div>
    </>
  );
}

interface BriefRailProps {
  brief: string;
  classification: Store["classification"];
  documentTitle: string | null;
  chunkCount: number;
  briefLabel?: string;
}

export function BriefRail({
  brief,
  classification,
  documentTitle,
  chunkCount,
  briefLabel = "Case Brief",
}: BriefRailProps) {
  const generatedBrief = classification?.summary?.trim() ?? "";
  const showGenerated = generatedBrief.length > 0;

  return (
    <div className="space-y-5 xl:col-span-3">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex flex-wrap items-center gap-2 text-sm">
            {briefLabel}
            {showGenerated && (
              <span className="rounded-full bg-emerald-soft px-2 py-0.5 font-mono text-[10px] font-medium text-emerald-ink">
                AI-generated
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {showGenerated ? (
            <p className="max-h-48 overflow-y-auto pr-1 text-xs leading-relaxed text-slate-700">
              {generatedBrief}
            </p>
          ) : (
            <p className="text-xs italic text-slate-400">
              Generating a structured case brief from your notes…
            </p>
          )}
          {brief.trim() && (
            <details className="rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2">
              <summary className="cursor-pointer font-mono text-[10px] uppercase tracking-wider text-slate-400">
                As submitted
              </summary>
              <p className="mt-2 max-h-24 overflow-y-auto text-[11px] leading-relaxed text-slate-500">
                {brief}
              </p>
            </details>
          )}
        </CardContent>
      </Card>

      {classification && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Haiku Classification</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="lavender">{classification.domain}</Badge>
              <Badge variant="titanium" className="font-mono">
                conf {(classification.confidence * 100).toFixed(0)}%
              </Badge>
            </div>
            {classification.coreActs.length > 0 && (
              <div>
                <p className="mb-1 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  In-force Acts
                </p>
                <ul className="space-y-0.5 text-xs text-slate-600">
                  {classification.coreActs.map((act) => (
                    <li key={act}>· {act}</li>
                  ))}
                </ul>
              </div>
            )}
            {(classification.flaggedCodes?.length ?? 0) > 0 && (
              <div>
                <p className="mb-1 font-mono text-[10px] uppercase tracking-wider text-amber-ink">
                  Not treated as in force
                </p>
                <ul className="space-y-1 text-[11px] text-amber-ink">
                  {classification.flaggedCodes.map((code) => (
                    <li key={code.title}>
                      · {code.title}
                      <span className="block text-slate-400">{code.note}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {(classification.provisions?.length
              ? classification.provisions
              : classification.sections.map((s) => ({ provision: s, act: "" }))
            ).length > 0 && (
              <div>
                <p className="mb-1 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  Provisions
                </p>
                <div className="flex flex-wrap gap-1">
                  {(classification.provisions?.length
                    ? classification.provisions
                    : classification.sections.map((s) => ({ provision: s, act: "" }))
                  ).map((item) => (
                    <Badge
                      key={`${item.act}:${item.provision}`}
                      variant="outline"
                      className="font-mono text-[10px]"
                    >
                      {item.provision}
                      {item.act ? ` · ${item.act}` : ""}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            <div className="flex flex-wrap gap-1">
              {classification.keywords.map((keyword) => (
                <span
                  key={keyword}
                  className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-600"
                >
                  {keyword}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <ForumCard classification={classification} />
      <LimitationStrip limitation={classification?.limitation} />
      <LegalDisclaimer />

      {documentTitle && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <FileText className="h-4 w-4 text-slate-500" />
              Attached Document
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-xs text-slate-700">{documentTitle}</p>
            <p className="mt-1 text-[11px] text-slate-400">
              {chunkCount} hierarchical chunks indexed for BM25 retrieval.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
