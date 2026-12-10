"use client";

import { Clock, TriangleAlert } from "lucide-react";
import type { LimitationCard } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function LimitationStrip({ limitation }: { limitation?: LimitationCard | null }) {
  if (!limitation) return null;

  return (
    <Card className={limitation.unknown ? "border-amber/30" : "border-slate-100"}>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm">
          <Clock className="h-4 w-4 text-amber-ink" />
          Limitation & maintainability
          <Badge variant={limitation.unknown ? "bench" : "defence"} className="ml-auto">
            {limitation.unknown ? "unknown clock" : "statutory clock"}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <p className="text-sm font-semibold text-neutral-950">{limitation.period}</p>
        <p className="text-xs text-slate-600">Starts: {limitation.startsFrom}</p>
        {limitation.statuteBasis && (
          <p className="font-mono text-[11px] text-slate-500">{limitation.statuteBasis}</p>
        )}
        {limitation.condonable != null && (
          <p className="text-[11px] text-slate-500">
            Delay condonation: {limitation.condonable ? "often available if explained" : "treat as strict until confirmed"}
          </p>
        )}
        {limitation.warning && (
          <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-amber-ink">
            <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {limitation.warning}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
