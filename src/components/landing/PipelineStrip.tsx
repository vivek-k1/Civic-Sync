"use client";

import { motion } from "framer-motion";
import { FileText, Cpu, Database, Swords, Gauge, ArrowRight } from "lucide-react";

const STAGES = [
  { icon: FileText, label: "Narrative Intake", sub: "Raw civic problem" },
  { icon: Cpu, label: "Legal OS layer", sub: "Forum · limitation · canonical Acts" },
  { icon: Database, label: "Ranked dock", sub: "Kanoon · state · hierarchy" },
  { icon: Swords, label: "Sonnet Deliberation", sub: "Adversarial / Multi-persona" },
  { icon: Gauge, label: "Judicial Scoring", sub: "S = .4Pₛ + .4Pₚ + .2P𝒻" },
] as const;

export function PipelineStrip() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        className="rounded-3xl border border-slate-100 bg-white px-6 py-10 shadow-soft"
      >
        <p className="mb-8 text-center text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
          The zero-hallucination pipeline
        </p>
        <div className="flex flex-col items-stretch justify-between gap-6 lg:flex-row lg:items-center">
          {STAGES.map((stage, index) => (
            <div key={stage.label} className="flex flex-1 items-center gap-3">
              <div className="flex flex-1 flex-col items-center gap-2 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-neutral-950">
                  <stage.icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-neutral-950">{stage.label}</p>
                  <p className="text-xs text-slate-400">{stage.sub}</p>
                </div>
              </div>
              {index < STAGES.length - 1 && (
                <ArrowRight className="hidden h-4 w-4 shrink-0 text-slate-300 lg:block" />
              )}
            </div>
          ))}
        </div>
      </motion.div>
    </section>
  );
}
