"use client";

import { Landmark, MapPin, UserRound } from "lucide-react";
import type { Classification } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function ForumCard({ classification }: { classification: Classification | null }) {
  if (!classification?.forum) return null;
  const { forum } = classification;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm">
          <Landmark className="h-4 w-4 text-lavender-ink" />
          Forum & procedure
          <Badge variant="lavender" className="ml-auto font-mono">
            {(forum.confidence * 100).toFixed(0)}%
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm font-semibold text-neutral-950">{forum.primary}</p>
        <p className="text-xs leading-relaxed text-slate-600">{forum.procedure}</p>
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="outline">
            <UserRound className="h-3 w-3" />
            {forum.whoFiles}
          </Badge>
          {forum.factsState && (
            <Badge variant="titanium">
              <MapPin className="h-3 w-3" />
              {forum.factsState}
            </Badge>
          )}
        </div>
        <p className="text-[11px] leading-relaxed text-slate-400">{forum.territorialNote}</p>
      </CardContent>
    </Card>
  );
}
