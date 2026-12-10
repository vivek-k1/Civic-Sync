"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Check, Gavel, Network, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/shared/BrandLogo";

const TRUSTED = ["Indian Kanoon", "BM25 Retrieval", "Claude Sonnet", "Claude Haiku", "Zero Mock Law"];

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-white pb-16 pt-28 sm:pt-32">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_at_top,_rgba(167,139,250,0.08),_transparent_55%)]" />

      <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
        {/* Left — copy */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.21, 0.47, 0.32, 0.98] }}
        >
          <div className="mb-8">
            <BrandLogo height={96} priority />
          </div>

          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 shadow-soft">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald" />
            Zero-hallucination legal intelligence
          </div>

          <h1 className="text-balance text-5xl font-extrabold tracking-tight text-neutral-950 md:text-7xl">
            Democratizing Legal Intelligence
            <span className="block text-slate-400">with Agentic AI</span>
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-500">
            Run adversarial courtroom trials, multi-persona policy deliberations, and
            actionable rights checks — every claim grounded in live Indian Kanoon records.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link href="/courtroom">
              <Button size="lg" className="rounded-full px-8 py-3">
                Start Courtroom
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/deliberation">
              <Button size="lg" variant="outline" className="rounded-full px-8 py-3">
                AI Deliberation
              </Button>
            </Link>
            <Link href="/rights-checker">
              <Button size="lg" variant="ghost" className="rounded-full px-6">
                <ShieldCheck className="h-4 w-4" />
                Rights Checker
              </Button>
            </Link>
          </div>

          {/* Trusted-by strip */}
          <div className="mt-12 border-t border-slate-100 pt-8">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
              Trusted foundations
            </p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              {TRUSTED.map((name) => (
                <span
                  key={name}
                  className="text-sm font-semibold tracking-tight text-slate-300 grayscale"
                >
                  {name}
                </span>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Right — floating soft-3D widgets */}
        <div className="relative mx-auto h-[420px] w-full max-w-md lg:mx-0 lg:h-[480px] lg:max-w-none">
          <motion.div
            className="absolute left-0 top-6 z-20 w-[78%] rounded-3xl border border-slate-100 bg-white p-5 shadow-float-lg"
            animate={{ y: [0, -12, 0] }}
            transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-soft text-rose-ink">
                  <Gavel className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-neutral-950">Jury Propensity</p>
                  <p className="text-xs text-slate-400">Haiku Judicial Node</p>
                </div>
              </div>
              <span className="rounded-full bg-amber-soft px-2.5 py-1 text-[10px] font-semibold text-amber-ink">
                Live
              </span>
            </div>
            <div className="relative mx-auto mb-3 h-24 w-44 overflow-hidden">
              <div className="absolute inset-x-0 bottom-0 h-24 rounded-t-full border-[10px] border-b-0 border-slate-100" />
              <div className="absolute inset-x-0 bottom-0 h-24 rounded-t-full border-[10px] border-b-0 border-transparent border-l-rose border-r-emerald" />
              <div className="absolute bottom-0 left-1/2 h-16 w-0.5 origin-bottom -translate-x-1/2 rotate-[-18deg] bg-neutral-950" />
            </div>
            <p className="text-center text-sm font-semibold text-neutral-950">
              Leaning Defence Counsel
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-2xl bg-slate-50 px-3 py-2">
                <p className="text-[10px] text-slate-400">Side A</p>
                <p className="text-lg font-bold text-neutral-950">62.4</p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-3 py-2">
                <p className="text-[10px] text-slate-400">Side B</p>
                <p className="text-lg font-bold text-neutral-950">71.2</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            className="absolute bottom-8 right-0 z-30 w-[72%] rounded-3xl border border-slate-100 bg-white p-4 shadow-float"
            animate={{ y: [0, 10, 0] }}
            transition={{ duration: 8.5, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
          >
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-lavender-soft text-lavender-ink">
                <Network className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-neutral-950">Persona Briefs</p>
                <p className="text-xs text-slate-400">3 perspectives · synthesizing</p>
              </div>
            </div>
            <div className="space-y-2">
              {["Gig Worker", "Compliance Expert", "Urban Tenant"].map((label, i) => (
                <div
                  key={label}
                  className="flex items-center gap-2 rounded-2xl bg-slate-50 px-3 py-2"
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      i === 0 ? "bg-amber" : i === 1 ? "bg-lavender" : "bg-cyan"
                    }`}
                  />
                  <span className="flex-1 text-xs font-medium text-slate-700">{label}</span>
                  <Check className="h-3.5 w-3.5 text-emerald" />
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            className="absolute right-4 top-0 z-10 w-40 rounded-3xl border border-slate-100 bg-white p-4 shadow-float"
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 6.5, repeat: Infinity, ease: "easeInOut", delay: 0.8 }}
          >
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Citation
            </p>
            <p className="mt-2 text-xs font-semibold leading-snug text-neutral-950">
              Maneka Gandhi v. Union of India
            </p>
            <p className="mt-1 font-mono text-[10px] text-emerald-ink">✓ docid=1766147</p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
