"use client";

import { Gavel, Loader2, Sparkles, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ArgueMode, CourtroomSide } from "@/lib/types";
import type { CourtroomPair } from "@/lib/personas";
import { cn } from "@/lib/utils";

interface ArgumentComposerProps {
  pair: CourtroomPair;
  activeSide: CourtroomSide;
  argueMode: ArgueMode;
  argumentDraft: string;
  turnCount: number;
  maxTurns: number;
  delivering: boolean;
  trialComplete: boolean;
  onSideChange: (side: CourtroomSide) => void;
  onModeChange: (mode: ArgueMode) => void;
  onDraftChange: (draft: string) => void;
  onDeliver: () => void;
  onEndTrial: () => void;
}

export function ArgumentComposer({
  pair,
  activeSide,
  argueMode,
  argumentDraft,
  turnCount,
  maxTurns,
  delivering,
  trialComplete,
  onSideChange,
  onModeChange,
  onDraftChange,
  onDeliver,
  onEndTrial,
}: ArgumentComposerProps) {
  const atCap = maxTurns > 0 && turnCount >= maxTurns;
  const guidedBlocked = argueMode === "guided" && argumentDraft.trim().length < 12;
  const canDeliver = !delivering && !trialComplete && !atCap && !guidedBlocked;

  return (
    <Card className="border-neutral-200 shadow-soft">
      <CardHeader className="pb-3">
        <CardTitle className="flex flex-wrap items-center gap-2 text-base">
          <Gavel className="h-4 w-4" />
          Argue this turn
          <Badge variant="titanium" className="ml-auto font-mono">
            Turn {turnCount + 1}
            {maxTurns > 0 ? ` / ${maxTurns}` : ""}
          </Badge>
        </CardTitle>
        <CardDescription>
          Pick a side, choose guided or auto, then deliver. Switch sides whenever you like — the
          engine will not auto-run both counsel.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Speaking as
          </p>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { side: "sideA" as const, persona: pair.sideA },
                { side: "sideB" as const, persona: pair.sideB },
              ] as const
            ).map(({ side, persona }) => (
              <button
                key={side}
                type="button"
                disabled={delivering || trialComplete}
                onClick={() => onSideChange(side)}
                className={cn(
                  "rounded-2xl border px-3 py-3 text-left transition-colors disabled:opacity-50",
                  activeSide === side
                    ? persona.color === "prosecution"
                      ? "border-rose/40 bg-rose-soft text-rose-ink"
                      : persona.color === "statute"
                        ? "border-cyan/40 bg-cyan-soft text-cyan-ink"
                        : "border-emerald/40 bg-emerald-soft text-emerald-ink"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                )}
              >
                <span className="block text-sm font-bold">{persona.label}</span>
                <span className="mt-0.5 block text-[11px] opacity-70">
                  {side === "sideA" ? "Side A" : "Side B"}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Generation mode
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={delivering || trialComplete}
              onClick={() => onModeChange("guided")}
              className={cn(
                "flex flex-1 items-center justify-center gap-2 rounded-2xl border px-3 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50",
                argueMode === "guided"
                  ? "border-neutral-950 bg-neutral-950 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
              )}
            >
              <Wand2 className="h-4 w-4" />
              Guided
            </button>
            <button
              type="button"
              disabled={delivering || trialComplete}
              onClick={() => onModeChange("auto")}
              className={cn(
                "flex flex-1 items-center justify-center gap-2 rounded-2xl border px-3 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50",
                argueMode === "auto"
                  ? "border-neutral-950 bg-neutral-950 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
              )}
            >
              <Sparkles className="h-4 w-4" />
              Auto AI
            </button>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            {argueMode === "guided"
              ? "Write the points you want argued — Sonnet refines them into counsel speech."
              : "Sonnet invents the full argument for the selected side. Optional hints welcome."}
          </p>
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-neutral-950">
            {argueMode === "guided" ? "Your argument points" : "Optional hints (optional)"}
          </label>
          <Textarea
            value={argumentDraft}
            onChange={(event) => onDraftChange(event.target.value)}
            rows={4}
            disabled={delivering || trialComplete || atCap}
            placeholder={
              argueMode === "guided"
                ? "e.g. Landlord kept ₹80,000 deposit after clean handover; demand refund with interest; cite lease clause 12…"
                : "Optional focus, e.g. emphasise limitation / deny maintainability…"
            }
          />
        </div>

        {atCap && (
          <p className="rounded-xl border border-amber/30 bg-amber-soft px-3 py-2 text-xs text-amber-ink">
            Turn cap reached ({maxTurns}). End the trial or raise the cap in a new session.
          </p>
        )}

        {trialComplete && (
          <p className="rounded-xl border border-emerald/30 bg-emerald-soft px-3 py-2 text-xs text-emerald-ink">
            Trial closed. Export the report or reset to open a new matter.
          </p>
        )}

        <div className="flex flex-col gap-2 sm:flex-row">
          <Button className="flex-1" disabled={!canDeliver} onClick={onDeliver}>
            {delivering ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Delivering…
              </>
            ) : (
              <>
                <Gavel className="h-4 w-4" />
                Deliver argument
              </>
            )}
          </Button>
          <Button
            variant="outline"
            disabled={delivering || trialComplete || turnCount === 0}
            onClick={onEndTrial}
          >
            End trial
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
