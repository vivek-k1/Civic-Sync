"use client";

import { Sparkles } from "lucide-react";
import type { RightsResponse } from "@/lib/types";
import { composeRightsSummary } from "@/lib/rights-answer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function RightsAnswer({ result }: { result: RightsResponse }) {
  const summary = composeRightsSummary(result);
  const firstStep = result.steps[0];

  return (
    <Card className="overflow-hidden border-neutral-200 shadow-float">
      <div className="h-1 bg-neutral-950" />
      <CardHeader className="pb-2">
        <CardTitle className="flex flex-wrap items-center gap-2 text-sm">
          <Sparkles className="h-4 w-4 text-neutral-950" />
          Your answer
          <Badge variant="lavender">{result.domain}</Badge>
          <Badge variant={result.grounded ? "defence" : "bench"} className="ml-auto">
            {result.grounded ? "✓ live-grounded via Kanoon" : "⚠ no live grounding"}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-[17px] font-medium leading-relaxed text-neutral-900">{summary}</p>

        {result.statutes.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {result.statutes.map((statute) => (
              <Badge key={statute} variant="outline" className="font-mono text-[10px]">
                {statute}
              </Badge>
            ))}
          </div>
        )}

        {firstStep && (
          <div className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3">
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Start here
            </p>
            <p className="mt-1 text-sm font-semibold text-neutral-950">{firstStep.title}</p>
            {firstStep.description && (
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{firstStep.description}</p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
