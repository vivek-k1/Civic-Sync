"use client";

import { FolderOpen } from "lucide-react";
import type { EvidenceItem } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function EvidencePack({ items }: { items: EvidenceItem[] }) {
  if (!items?.length) return null;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm">
          <FolderOpen className="h-4 w-4 text-cyan-ink" />
          Evidence pack
          <Badge variant="default" className="ml-auto">
            {items.length} documents
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {items.map((item) => (
          <div key={item.title} className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3">
            <p className="text-xs font-semibold text-neutral-950">{item.title}</p>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{item.why}</p>
            {item.typicallyHeldBy && (
              <p className="mt-1 font-mono text-[10px] uppercase tracking-wide text-slate-400">
                Usually with: {item.typicallyHeldBy}
              </p>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
