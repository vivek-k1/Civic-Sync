"use client";

import { FilePenLine } from "lucide-react";
import type { DraftNotice } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function DraftNoticePanel({ draft }: { draft?: DraftNotice | null }) {
  if (!draft?.body) return null;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm">
          <FilePenLine className="h-4 w-4 text-slate-600" />
          {draft.title || "Draft template"}
          <Badge variant="outline" className="ml-auto font-mono">
            {draft.kind.replace(/_/g, " ")}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <p className="text-[11px] text-slate-400">
          Skeleton only — placeholders in [BRACKETS]. Not a signed pleading.
        </p>
        <pre className="max-h-80 overflow-y-auto whitespace-pre-wrap rounded-2xl bg-slate-50 p-4 font-sans text-xs leading-relaxed text-slate-700">
          {draft.body}
        </pre>
      </CardContent>
    </Card>
  );
}
