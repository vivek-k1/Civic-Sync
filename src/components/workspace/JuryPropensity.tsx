"use client";

import { motion } from "framer-motion";
import { ShieldAlert, Gauge as GaugeIcon } from "lucide-react";
import type { JudgeScorecard } from "@/lib/types";
import { clamp, cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const GAUGE_SIZE = 220;
const CENTER = GAUGE_SIZE / 2;
const RADIUS = 86;

function arcPath(startAngle: number, endAngle: number, radius: number): string {
  const start = {
    x: CENTER + radius * Math.sin((startAngle * Math.PI) / 180),
    y: CENTER - radius * Math.cos((startAngle * Math.PI) / 180),
  };
  const end = {
    x: CENTER + radius * Math.sin((endAngle * Math.PI) / 180),
    y: CENTER - radius * Math.cos((endAngle * Math.PI) / 180),
  };
  const largeArc = Math.abs(endAngle - startAngle) > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

interface NeedleGaugeProps {
  value: number;
  sideALabel: string;
  sideBLabel: string;
  sideAColor: string;
  sideBColor: string;
}

function NeedleGauge({ value, sideALabel, sideBLabel, sideAColor, sideBColor }: NeedleGaugeProps) {
  const angle = clamp(value, -100, 100) * 0.72;

  return (
    <div className="relative mx-auto" style={{ width: GAUGE_SIZE, height: GAUGE_SIZE * 0.62 }}>
      <svg
        width={GAUGE_SIZE}
        height={GAUGE_SIZE * 0.62}
        viewBox={`0 0 ${GAUGE_SIZE} ${GAUGE_SIZE * 0.62}`}
        className="overflow-visible"
      >
        <path
          d={arcPath(-78, 78, RADIUS)}
          fill="none"
          stroke="#F1F5F9"
          strokeWidth={13}
          strokeLinecap="round"
        />
        <path
          d={arcPath(-78, -6, RADIUS)}
          fill="none"
          stroke={sideAColor}
          strokeOpacity={0.85}
          strokeWidth={13}
          strokeLinecap="round"
        />
        <path
          d={arcPath(6, 78, RADIUS)}
          fill="none"
          stroke={sideBColor}
          strokeOpacity={0.85}
          strokeWidth={13}
          strokeLinecap="round"
        />
        {[-72, -36, 0, 36, 72].map((tick) => {
          const outer = {
            x: CENTER + (RADIUS + 13) * Math.sin((tick * Math.PI) / 180),
            y: CENTER - (RADIUS + 13) * Math.cos((tick * Math.PI) / 180),
          };
          const inner = {
            x: CENTER + (RADIUS + 6) * Math.sin((tick * Math.PI) / 180),
            y: CENTER - (RADIUS + 6) * Math.cos((tick * Math.PI) / 180),
          };
          return (
            <line
              key={tick}
              x1={inner.x}
              y1={inner.y}
              x2={outer.x}
              y2={outer.y}
              stroke="#CBD5E1"
              strokeWidth={1.5}
            />
          );
        })}
        <motion.g
          initial={false}
          animate={{ rotate: angle }}
          transition={{ type: "spring", stiffness: 60, damping: 14 }}
          style={{ originX: `${CENTER}px`, originY: `${CENTER}px` }}
        >
          <line
            x1={CENTER}
            y1={CENTER}
            x2={CENTER}
            y2={CENTER - RADIUS + 4}
            stroke="#0A0A0A"
            strokeWidth={2.5}
            strokeLinecap="round"
          />
          <circle cx={CENTER} cy={CENTER - RADIUS + 4} r={3.5} fill="#0A0A0A" />
        </motion.g>
        <circle cx={CENTER} cy={CENTER} r={7} fill="#FFFFFF" stroke="#0A0A0A" strokeWidth={1.5} />
      </svg>

      <span
        className="absolute bottom-1 left-0 max-w-[38%] truncate font-mono text-[10px]"
        style={{ color: sideAColor }}
      >
        {sideALabel}
      </span>
      <span
        className="absolute bottom-1 right-0 max-w-[38%] truncate text-right font-mono text-[10px]"
        style={{ color: sideBColor }}
      >
        {sideBLabel}
      </span>
    </div>
  );
}

function ScoreBar({ label, value, colorClass }: { label: string; value: number; colorClass: string }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between font-mono text-[11px] text-slate-400">
        <span>{label}</span>
        <span className="text-slate-700">{value}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
        <motion.div
          className={cn("h-full rounded-full", colorClass)}
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 0.7, ease: "easeOut" }}
        />
      </div>
    </div>
  );
}

interface JuryPropensityProps {
  scorecards: JudgeScorecard[];
  judging: boolean;
  sideAColorTrack: "prosecution" | "statute";
}

const TRACK_HEX = {
  prosecution: "#FB7185",
  statute: "#22D3EE",
  defence: "#34D399",
} as const;

export function JuryPropensity({ scorecards, judging, sideAColorTrack }: JuryPropensityProps) {
  const latest = scorecards[scorecards.length - 1];
  const sideAColor = TRACK_HEX[sideAColorTrack];
  const sideBColor = TRACK_HEX.defence;
  const needleValue = latest ? (latest.sideB.composite - latest.sideA.composite) * 2.2 : 0;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm">
          <GaugeIcon className="h-4 w-4 text-amber-ink" />
          Jury Propensity · Haiku Judicial Node
          {judging && (
            <span className="ml-auto flex items-center gap-1.5 font-mono text-[11px] font-normal text-slate-400">
              <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-amber" />
              scoring…
            </span>
          )}
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        <NeedleGauge
          value={needleValue}
          sideALabel={latest?.sideALabel ?? "Side A"}
          sideBLabel={latest?.sideBLabel ?? "Side B"}
          sideAColor={sideAColor}
          sideBColor={sideBColor}
        />

        <div className="text-center">
          <motion.p
            key={latest?.leaning ?? "pending"}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-lg font-bold text-neutral-950"
          >
            {latest ? latest.leaning : "Awaiting First Round"}
          </motion.p>
          {latest && (
            <p className="font-mono text-[11px] text-slate-400">
              Round {latest.round} · S = 0.4·Pₛ + 0.4·Pₚ + 0.2·P𝒻
            </p>
          )}
        </div>

        {latest && (
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2.5 rounded-2xl border border-slate-100 bg-slate-50/80 p-3">
              <div className="flex items-baseline justify-between">
                <span className="truncate text-xs font-semibold" style={{ color: sideAColor }}>
                  {latest.sideALabel}
                </span>
                <span className="font-mono text-lg font-bold text-neutral-950">
                  {latest.sideA.composite}
                </span>
              </div>
              <ScoreBar label="P_statute" value={latest.sideA.statute} colorClass="bg-cyan" />
              <ScoreBar label="P_precedent" value={latest.sideA.precedent} colorClass="bg-amber" />
              <ScoreBar label="P_factual" value={latest.sideA.factual} colorClass="bg-slate-400" />
              <p className="pt-1 text-[11px] leading-snug text-slate-500">{latest.sideA.reasoning}</p>
            </div>

            <div className="space-y-2.5 rounded-2xl border border-slate-100 bg-slate-50/80 p-3">
              <div className="flex items-baseline justify-between">
                <span className="truncate text-xs font-semibold text-emerald-ink">
                  {latest.sideBLabel}
                </span>
                <span className="font-mono text-lg font-bold text-neutral-950">
                  {latest.sideB.composite}
                </span>
              </div>
              <ScoreBar label="P_statute" value={latest.sideB.statute} colorClass="bg-cyan" />
              <ScoreBar label="P_precedent" value={latest.sideB.precedent} colorClass="bg-amber" />
              <ScoreBar label="P_factual" value={latest.sideB.factual} colorClass="bg-slate-400" />
              <p className="pt-1 text-[11px] leading-snug text-slate-500">{latest.sideB.reasoning}</p>
            </div>
          </div>
        )}

        {latest && latest.integrity !== "clean" && (
          <div className="flex items-start gap-2 rounded-2xl border border-amber/30 bg-amber-soft px-3 py-2.5 text-xs text-amber-ink">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Ungrounded reference{latest.unsupportedCitations.length > 1 ? "s" : ""} detected:{" "}
              {latest.unsupportedCitations.slice(0, 3).join("; ")}
              {latest.unsupportedCitations.length > 3 ? "…" : ""}
            </span>
          </div>
        )}

        {scorecards.length > 1 && (
          <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3">
            <p className="mb-2 font-mono text-[11px] text-slate-400">Composite trajectory</p>
            <div className="flex items-end gap-1.5" style={{ height: 44 }}>
              {scorecards.map((card, index) => (
                <div key={index} className="flex flex-1 items-end gap-0.5">
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${(card.sideA.composite / 100) * 44}px` }}
                    className="flex-1 rounded-sm"
                    style={{ backgroundColor: sideAColor, opacity: 0.85 }}
                  />
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${(card.sideB.composite / 100) * 44}px` }}
                    className="flex-1 rounded-sm"
                    style={{ backgroundColor: sideBColor, opacity: 0.85 }}
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
