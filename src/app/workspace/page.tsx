"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Swords, Users, ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/shared/Navbar";
import { Footer } from "@/components/shared/Footer";
import { Badge } from "@/components/ui/badge";
import { LegalDisclaimer } from "@/components/shared/LegalDisclaimer";

const MODES = [
  {
    href: "/courtroom",
    title: "Courtroom Simulation",
    description:
      "Domain-correct counsel (workman vs management, complainant vs opposite party) with a ranked Kanoon dock and a Haiku scorecard.",
    icon: Swords,
    tone: "rose" as const,
    cta: "Open Courtroom",
    details: [
      "Forum + limitation card at classify time",
      "Ranked dock (SC → home HC → district)",
      "Interactive SSE turns",
    ],
  },
  {
    href: "/deliberation",
    title: "AI Deliberation",
    description:
      "2–4 civic personas evaluate a policy in parallel. A Master Synthesizer drops every uncited claim.",
    icon: Users,
    tone: "lavender" as const,
    cta: "Open Deliberation",
    details: [
      "Student · Officer · Gig Worker · Tenant…",
      "Parallel persona briefs",
      "Cross-verified synthesis",
    ],
  },
  {
    href: "/rights-checker",
    title: "Rights Checker",
    description:
      "Rights first, then evidence, remedies, a draft notice skeleton, and a chronological escalation path — live Kanoon only.",
    icon: ShieldCheck,
    tone: "emerald" as const,
    cta: "Check rights",
    details: [
      "Forum, limitation, evidence pack",
      "Statutory remedies with quantum hints",
      "Template notice — not a pleading",
    ],
  },
] as const;

export default function WorkspaceChooserPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-28 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12 text-center"
        >
          <Badge variant="outline" className="mb-4 font-mono">
            Choose your engine
          </Badge>
          <h1 className="text-4xl font-extrabold tracking-tight text-neutral-950 sm:text-5xl">
            Three modes. One legal operating layer.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed text-slate-500">
            Classification emits forum, limitation, and canonical Acts. The dock is ranked by
            authority and fact-state before anyone argues.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {MODES.map((mode, index) => {
            const Icon = mode.icon;
            const iconTone =
              mode.tone === "rose"
                ? "bg-rose-soft text-rose-ink"
                : mode.tone === "emerald"
                  ? "bg-emerald-soft text-emerald-ink"
                  : "bg-lavender-soft text-lavender-ink";
            return (
              <motion.div
                key={mode.href}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.08 }}
              >
                <Link
                  href={mode.href}
                  className="group flex h-full flex-col rounded-3xl border border-slate-100 bg-white p-7 shadow-soft transition-all hover:-translate-y-1 hover:shadow-float"
                >
                  <div
                    className={`mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl ${iconTone}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="text-xl font-bold tracking-tight text-neutral-950">
                    {mode.title}
                  </h2>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-500">
                    {mode.description}
                  </p>
                  <ul className="mt-5 space-y-1.5 border-t border-slate-100 pt-4 text-[11px] text-slate-400">
                    {mode.details.map((detail) => (
                      <li key={detail}>· {detail}</li>
                    ))}
                  </ul>
                  <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-neutral-950">
                    {mode.cta}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
              </motion.div>
            );
          })}
        </div>
        <div className="mx-auto mt-10 max-w-2xl text-center">
          <LegalDisclaimer />
        </div>
      </main>
      <Footer />
    </div>
  );
}
