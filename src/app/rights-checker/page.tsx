"use client";

import { useCallback, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck,
  Search,
  AlertCircle,
  ExternalLink,
  Landmark,
  Clock,
  CheckCircle2,
  Scale,
  BookOpen,
} from "lucide-react";
import { Navbar } from "@/components/shared/Navbar";
import { Footer } from "@/components/shared/Footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { RightsResponse } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ForumCard } from "@/components/workspace/ForumCard";
import { LimitationStrip } from "@/components/workspace/LimitationStrip";
import { EvidencePack } from "@/components/workspace/EvidencePack";
import { RemediesBlock } from "@/components/workspace/RemediesBlock";
import { DraftNoticePanel } from "@/components/workspace/DraftNoticePanel";
import { LegalDisclaimer } from "@/components/shared/LegalDisclaimer";

type CheckerStatus = "idle" | "checking" | "complete" | "error";

const LOADING_STAGES = [
  "Classifying your situation…",
  "Issuing boolean queries to Indian Kanoon…",
  "Identifying your enforceable rights…",
  "Compiling a realistic action checklist…",
];

export default function RightsCheckerPage() {
  const [problem, setProblem] = useState("");
  const [status, setStatus] = useState<CheckerStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RightsResponse | null>(null);
  const [stageIndex, setStageIndex] = useState(0);

  const runCheck = useCallback(async () => {
    if (problem.trim().length < 10) {
      setError("Describe your situation in at least 10 characters.");
      setStatus("error");
      return;
    }
    setStatus("checking");
    setError(null);
    setResult(null);
    setStageIndex(0);

    const stageTimer = setInterval(
      () => setStageIndex((index) => Math.min(index + 1, LOADING_STAGES.length - 1)),
      4500
    );

    try {
      const response = await fetch("/api/rights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ problem }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Rights checker failed.");
      setResult(payload as RightsResponse);
      setStatus("complete");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Rights checker failed.");
      setStatus("error");
    } finally {
      clearInterval(stageTimer);
    }
  }, [problem]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/60">
      <Navbar />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-20 pt-28 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10 text-center"
        >
          <div className="mb-5 flex justify-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-soft text-emerald-ink shadow-soft">
              <ShieldCheck className="h-7 w-7" />
            </div>
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-neutral-950 sm:text-5xl">
            Deterministic Rights Checker
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed text-slate-500">
            Describe an active problem. First see the rights you hold under Indian law — then a
            grounded checklist of what to do next.
          </p>
        </motion.div>

        <Card className="mb-8">
          <CardContent className="space-y-4 pt-6">
            <Textarea
              value={problem}
              onChange={(event) => setProblem(event.target.value)}
              rows={5}
              placeholder="e.g. My landlord is refusing to return my security deposit two months after I vacated the flat in Pune, despite a clean handover…"
              disabled={status === "checking"}
            />
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <LegalDisclaimer className="text-xs leading-relaxed text-slate-400" />
              <Button onClick={runCheck} disabled={status === "checking"}>
                <Search className="h-4 w-4" />
                {status === "checking" ? "Verifying…" : "Check My Rights"}
              </Button>
            </div>
          </CardContent>
        </Card>

        <AnimatePresence>
          {status === "checking" && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mb-8 flex flex-col items-center gap-4 rounded-3xl border border-slate-100 bg-white px-6 py-12 shadow-soft"
            >
              <div className="relative h-12 w-12">
                <div className="absolute inset-0 animate-spin rounded-full border-2 border-slate-100 border-t-neutral-950" />
                <Scale className="absolute inset-0 m-auto h-5 w-5 text-neutral-950" />
              </div>
              <motion.p
                key={stageIndex}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="font-mono text-sm text-slate-500"
              >
                {LOADING_STAGES[stageIndex]}
              </motion.p>
            </motion.div>
          )}
        </AnimatePresence>

        {status === "error" && error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 flex items-start gap-2.5 rounded-2xl border border-rose/30 bg-rose-soft px-4 py-3 text-sm text-rose-ink"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </motion.div>
        )}

        {status === "complete" && result && (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex flex-wrap items-center gap-2 text-sm">
                  Situation Assessment
                  <Badge variant="lavender">{result.domain}</Badge>
                  <Badge variant={result.grounded ? "defence" : "bench"} className="ml-auto">
                    {result.grounded ? "✓ live-grounded via Kanoon" : "⚠ no live grounding"}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm leading-relaxed text-slate-700">{result.situation}</p>
                {result.statutes.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {result.statutes.map((statute) => (
                      <Badge key={statute} variant="outline" className="font-mono text-[10px]">
                        {statute}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {result.forum && (
              <ForumCard
                classification={{
                  domain: result.domain,
                  coreActs: result.statutes,
                  flaggedCodes: result.flaggedCodes ?? [],
                  sections: [],
                  provisions: [],
                  keywords: [],
                  summary: result.situation,
                  confidence: 0.7,
                  forum: result.forum,
                  limitation: result.limitation ?? {
                    period: "unknown — do not invent a number",
                    startsFrom: "",
                    condonable: null,
                    statuteBasis: "",
                    unknown: true,
                  },
                  factsState: result.forum.factsState,
                }}
              />
            )}
            <LimitationStrip limitation={result.limitation} />
            <EvidencePack items={result.evidence ?? []} />
            <RemediesBlock items={result.remedies ?? []} />
            <DraftNoticePanel draft={result.draft} />

            {(result.rights ?? []).length > 0 && (
              <Card className="border-emerald/25 bg-gradient-to-b from-emerald-soft/40 to-white">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-sm text-emerald-ink">
                    <BookOpen className="h-4 w-4" />
                    Your Rights
                    <Badge variant="defence" className="ml-auto">
                      {result.rights.length} identified
                    </Badge>
                  </CardTitle>
                  <p className="text-xs text-slate-500">
                    What you are entitled to under Indian law for this situation — before any
                    action steps.
                  </p>
                </CardHeader>
                <CardContent className="space-y-3">
                  {result.rights.map((right, index) => (
                    <motion.div
                      key={`${right.title}-${index}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.06 }}
                      className="rounded-2xl border border-emerald/20 bg-white p-4 shadow-soft"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-soft font-mono text-xs font-bold text-emerald-ink">
                          R{index + 1}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-bold text-neutral-950">{right.title}</h3>
                          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                            {right.explanation}
                          </p>
                          {right.basis && (
                            <p className="mt-2 font-mono text-[11px] text-emerald-ink/80">
                              Basis: {right.basis}
                            </p>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </CardContent>
              </Card>
            )}

            <div>
              <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-neutral-950">
                <CheckCircle2 className="h-4 w-4 text-emerald-ink" />
                What to do next
              </h2>
              <div className="relative">
                <div className="absolute bottom-6 left-[22px] top-6 w-px bg-gradient-to-b from-emerald/50 via-slate-200 to-slate-100" />
                <div className="space-y-4">
                  {result.steps.map((step, index) => (
                    <motion.div
                      key={step.order}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.12 + index * 0.08 }}
                      className="relative pl-14"
                    >
                      <div
                        className={cn(
                          "absolute left-0 top-4 flex h-11 w-11 items-center justify-center rounded-full border font-mono text-sm font-bold shadow-soft",
                          index === 0
                            ? "border-emerald/30 bg-emerald-soft text-emerald-ink"
                            : "border-slate-200 bg-white text-slate-600"
                        )}
                      >
                        {step.order}
                      </div>

                      <Card className="transition-shadow hover:shadow-float">
                        <CardContent className="pt-5">
                          <h3 className="flex items-center gap-2 text-sm font-bold text-neutral-950">
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-ink" />
                            {step.title}
                          </h3>
                          <p className="mt-2 text-sm leading-relaxed text-slate-600">
                            {step.description}
                          </p>

                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            {step.authority && (
                              <Badge variant="titanium">
                                <Landmark className="h-3 w-3" />
                                {step.authority}
                              </Badge>
                            )}
                            {step.timeframe && (
                              <Badge variant="bench">
                                <Clock className="h-3 w-3" />
                                {step.timeframe}
                              </Badge>
                            )}
                          </div>

                          {step.citations.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
                              {step.citations.map((citation) => (
                                <a
                                  key={citation.tid}
                                  href={citation.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded-full border border-emerald/20 bg-emerald-soft px-2 py-0.5 font-mono text-[11px] text-emerald-ink transition-colors hover:border-emerald/50"
                                >
                                  <ExternalLink className="h-3 w-3" />
                                  {citation.title} · tid={citation.tid}
                                </a>
                              ))}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>

          </motion.div>
        )}
      </main>

      <Footer />
    </div>
  );
}
