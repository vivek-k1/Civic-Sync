"use client";

import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { DELIBERATION_PERSONAS } from "@/lib/personas";
import type { AgentPersona } from "@/lib/types";
import { cn } from "@/lib/utils";

const ACCENTS: Record<AgentPersona["color"], { active: string; dot: string }> = {
  statute: { active: "border-cyan/40 bg-cyan-soft", dot: "bg-cyan" },
  prosecution: { active: "border-rose/40 bg-rose-soft", dot: "bg-rose" },
  defence: { active: "border-emerald/40 bg-emerald-soft", dot: "bg-emerald" },
  bench: { active: "border-amber/40 bg-amber-soft", dot: "bg-amber" },
  titanium: { active: "border-lavender/40 bg-lavender-soft", dot: "bg-lavender" },
};

interface PersonaMatrixProps {
  selectedIds: string[];
  onToggle: (id: string) => void;
  disabled?: boolean;
}

export function PersonaMatrix({ selectedIds, onToggle, disabled }: PersonaMatrixProps) {
  return (
    <div>
      <div className="mb-3 flex items-baseline justify-between">
        <p className="text-sm font-semibold text-neutral-950">Persona Matrix</p>
        <p
          className={cn(
            "font-mono text-[11px]",
            selectedIds.length >= 2 ? "text-emerald-ink" : "text-slate-400"
          )}
        >
          {selectedIds.length}/4 selected · min 2
        </p>
      </div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {DELIBERATION_PERSONAS.map((persona) => {
          const selected = selectedIds.includes(persona.id);
          const accent = ACCENTS[persona.color];
          return (
            <motion.button
              key={persona.id}
              type="button"
              whileHover={disabled ? undefined : { scale: 1.01 }}
              whileTap={disabled ? undefined : { scale: 0.99 }}
              onClick={() => !disabled && onToggle(persona.id)}
              disabled={disabled}
              className={cn(
                "relative rounded-2xl border p-4 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60",
                selected
                  ? accent.active
                  : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
              )}
            >
              <div className="flex items-center gap-2">
                <span className={cn("h-2 w-2 rounded-full", accent.dot)} />
                <span className="text-sm font-semibold text-neutral-950">{persona.label}</span>
                {selected && (
                  <span className="ml-auto flex h-5 w-5 items-center justify-center rounded-full bg-neutral-950 text-white">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-xs leading-snug text-slate-500">{persona.description}</p>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
