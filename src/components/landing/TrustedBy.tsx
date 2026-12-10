"use client";

import { motion } from "framer-motion";

const LOGOS = [
  "Supreme Court Digests",
  "Labour Forums",
  "Consumer Commissions",
  "Policy Labs",
  "Civic Clinics",
  "Legal Aid Desks",
];

export function TrustedBy() {
  return (
    <section className="border-y border-slate-100 bg-slate-50/60 py-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="mb-6 text-center text-xs font-semibold uppercase tracking-[0.2em] text-slate-400"
        >
          Built for institutions that need verifiable reasoning
        </motion.p>
        <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
          {LOGOS.map((logo, index) => (
            <motion.span
              key={logo}
              initial={{ opacity: 0, y: 8 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.05 }}
              className="text-sm font-semibold tracking-tight text-slate-300"
            >
              {logo}
            </motion.span>
          ))}
        </div>
      </div>
    </section>
  );
}
