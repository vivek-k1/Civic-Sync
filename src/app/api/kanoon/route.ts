/**
 * POST /api/kanoon — Grounded precedent search proxy.
 *
 * Strict API isolation: the Kanoon Authorization token exists only inside this
 * server process. The client receives normalized judgment metadata + absolute
 * indiankanoon.org anchors, never credentials.
 */
import { NextResponse } from "next/server";
import { searchKanoon, fetchPrecedentDock } from "@/lib/kanoon";
import type { Classification } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface KanoonProxyBody {
  query?: string;
  classification?: Classification;
  pagenum?: number;
}

export async function POST(request: Request) {
  let body: KanoonProxyBody;
  try {
    body = (await request.json()) as KanoonProxyBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (body.classification) {
    const dock = await fetchPrecedentDock(body.classification);
    return NextResponse.json(dock);
  }

  const query = (body.query ?? "").trim();
  if (!query) {
    return NextResponse.json(
      { error: "Provide either a `query` string or a `classification` payload." },
      { status: 400 }
    );
  }

  const result = await searchKanoon(query, body.pagenum ?? 0);
  return NextResponse.json(result);
}
