"use client";

import { Scale } from "lucide-react";
import type { RemedyItem } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function RemediesBlock({ items }: { items: RemedyItem[] }) {
  if (!items?.length) return null;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm">
          <Scale className="h-4 w-4 text-emerald-ink" />
          Remedies
          <Badge variant="defence" className="ml-auto">
            {items.length}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {items.map((item) => (
          <div key={item.title} className="rounded-2xl border border-emerald/20 bg-white p-3">
            <p className="text-xs font-semibold text-neutral-950">{item.title}</p>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{item.description}</p>
            <p className="mt-1.5 font-mono text-[10px] text-emerald-ink">{item.quantumHint}</p>
            {item.basis && (
              <p className="mt-1 text-[10px] text-slate-400">Basis: {item.basis}</p>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
