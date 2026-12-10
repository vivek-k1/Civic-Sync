"use client";

import { motion } from "framer-motion";
import {
  Layers,
  Swords,
  Users,
  ListChecks,
  Gauge,
  FileDown,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface BentoFeature {
  title: string;
  description: string;
  icon: LucideIcon;
  tone: "lavender" | "rose" | "emerald" | "amber" | "cyan";
  span: string;
  detail: string;
}

const FEATURES: BentoFeature[] = [
  {
    title: "Hierarchical BM25 Ingestion",
    description:
      "Policies parse as Chapter → Section → Clause. Child chunks inherit parent scope so retrieval stays structurally honest.",
    icon: Layers,
    tone: "cyan",
    span: "md:col-span-2",
    detail: "Okapi BM25 · k₁ = 1.2 · b = 0.75",
  },
  {
    title: "Adversarial Courtroom",
    description:
      "Dual counsel argue in rolling turns. Every claim is pinned to a verified Kanoon document id.",
    icon: Swords,
    tone: "rose",
    span: "md:col-span-1",
    detail: "✓ Case title · docid validated",
  },
  {
    title: "Multi-Persona Deliberation",
    description:
      "Select 2–4 civic perspectives. A Master Synthesizer drops every uncited claim before summarizing.",
    icon: Users,
    tone: "lavender",
    span: "md:col-span-1",
    detail: "Parallel briefs → synthesis",
  },
  {
    title: "Actionable Rights Verification",
    description:
      "Describe a problem. Receive a plain-language chronological checklist with source-linked steps.",
    icon: ListChecks,
    tone: "amber",
    span: "md:col-span-2",
    detail: "Notice → forum → appeal",
  },
  {
    title: "Haiku Judicial Jury Node",
    description:
      "Live propensity scoring after every turn using statute, precedent, and factual benchmarks.",
    icon: Gauge,
    tone: "amber",
    span: "md:col-span-2",
    detail: "S = 0.4·Pₛ + 0.4·Pₚ + 0.2·P𝒻",
  },
  {
    title: "Trial Report Export",
    description:
      "One click compiles brief, dock, transcript, and scorecards into a print-ready offline PDF.",
    icon: FileDown,
    tone: "emerald",
    span: "md:col-span-1",
    detail: "Local · offline · instant",
  },
];

const TONE: Record<
  BentoFeature["tone"],
  { icon: string; chip: string }
> = {
  lavender: { icon: "bg-lavender-soft text-lavender-ink", chip: "bg-lavender-soft text-lavender-ink" },
  rose: { icon: "bg-rose-soft text-rose-ink", chip: "bg-rose-soft text-rose-ink" },
  emerald: { icon: "bg-emerald-soft text-emerald-ink", chip: "bg-emerald-soft text-emerald-ink" },
  amber: { icon: "bg-amber-soft text-amber-ink", chip: "bg-amber-soft text-amber-ink" },
  cyan: { icon: "bg-cyan-soft text-cyan-ink", chip: "bg-cyan-soft text-cyan-ink" },
};

export function BentoGrid() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-24 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.55 }}
        className="mx-auto mb-14 max-w-2xl text-center"
      >
        <h2 className="text-4xl font-extrabold tracking-tight text-neutral-950 sm:text-5xl">
          Clarity at every layer
        </h2>
        <p className="mt-4 text-lg leading-relaxed text-slate-500">
          If it isn&apos;t in a verified record, it doesn&apos;t appear on your screen.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {FEATURES.map((feature, index) => {
          const tone = TONE[feature.tone];
          return (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.45, delay: index * 0.05 }}
              whileHover={{ y: -4 }}
              className={cn(
                "rounded-3xl border border-slate-100 bg-white p-7 shadow-soft transition-shadow hover:shadow-float",
                feature.span
              )}
            >
              <div
                className={cn(
                  "mb-5 inline-flex h-11 w-11 items-center justify-center rounded-2xl",
                  tone.icon
                )}
              >
                <feature.icon className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold tracking-tight text-neutral-950">
                {feature.title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-500">
                {feature.description}
              </p>
              <div
                className={cn(
                  "mt-5 inline-flex rounded-full px-3 py-1 font-mono text-[11px] font-medium",
                  tone.chip
                )}
              >
                {feature.detail}
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
