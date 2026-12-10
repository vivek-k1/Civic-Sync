/**
 * POST /api/judge — Haiku Judicial Jury Node (mathematical score carding).
 *
 * After every completed argument turn the client posts the transcript state.
 * Haiku scores each side on three benchmarks (0-100 each):
 *   P_statute   — statutory anchoring quality
 *   P_precedent — precedent strength (validated citations only)
 *   P_factual   — factual coherence with the case brief
 *
 * The composite is computed DETERMINISTICALLY server-side:
 *   S_jury = 0.4 · P_statute + 0.4 · P_precedent + 0.2 · P_factual
 *
 * Citation integrity is derived from validator flags, not model opinion.
 */
import { NextResponse } from "next/server";
import { createMessage, extractJson, textOf } from "@/lib/anthropic";
import { clamp } from "@/lib/utils";
import type { JudgeRequest, JudgeScorecard, SideScore } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const WEIGHTS = { statute: 0.4, precedent: 0.4, factual: 0.2 } as const;

interface RawSide {
  statute?: number;
  precedent?: number;
  factual?: number;
  reasoning?: string;
}

interface RawJudge {
  sideA?: RawSide;
  sideB?: RawSide;
}

function normalizeSide(raw: RawSide | undefined): SideScore {
  const statute = clamp(Math.round(raw?.statute ?? 0), 0, 100);
  const precedent = clamp(Math.round(raw?.precedent ?? 0), 0, 100);
  const factual = clamp(Math.round(raw?.factual ?? 0), 0, 100);
  const composite = Number(
    (
      WEIGHTS.statute * statute +
      WEIGHTS.precedent * precedent +
      WEIGHTS.factual * factual
    ).toFixed(1)
  );
  return {
    statute,
    precedent,
    factual,
    composite,
    reasoning: typeof raw?.reasoning === "string" ? raw.reasoning : "No reasoning supplied.",
  };
}

export async function POST(request: Request) {
  let body: JudgeRequest;
  try {
    body = (await request.json()) as JudgeRequest;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body.transcript || body.transcript.length === 0) {
    return NextResponse.json({ error: "Transcript is empty." }, { status: 400 });
  }

  // Deterministic integrity check from validator flags — never model opinion.
  const unsupportedCitations = body.transcript
    .flatMap((turn) => turn.citations.filter((citation) => !citation.validated))
    .map((citation) => citation.label);

  const transcriptText = body.transcript
    .map((turn) => {
      const cited = turn.citations
        .map((c) => `${c.validated ? "VALIDATED" : "UNGROUNDED"}: ${c.label}`)
        .join("; ");
      return `${turn.personaLabel} [${turn.side ?? "n/a"}]:\n${turn.content}\nCitations → ${cited || "none"}`;
    })
    .join("\n\n");

  const system = `You are the Judicial Jury Node of an Indian moot court. Score both sides on the transcript with strict analytical detachment.

Benchmarks, each 0-100:
- "statute": statutory anchoring — does the side tie arguments to specific, applicable provisions?
- "precedent": precedent strength — quality and relevance of VALIDATED citations only. UNGROUNDED citations must actively reduce this score.
- "factual": factual coherence — consistency with the case brief, no invented facts.

Respond with ONLY this JSON, no prose:
{
  "sideA": {"statute": n, "precedent": n, "factual": n, "reasoning": "2 sentences"},
  "sideB": {"statute": n, "precedent": n, "factual": n, "reasoning": "2 sentences"}
}`;

  try {
    const message = await createMessage({
      max_tokens: 900,
      system,
      messages: [
        {
          role: "user",
          content: `CASE BRIEF:\n${body.brief.slice(0, 2500)}\n\nsideA = ${body.sideALabel}\nsideB = ${body.sideBLabel}\n\nTRANSCRIPT THROUGH ROUND ${body.round}:\n${transcriptText.slice(0, 9000)}\n\nScore both sides now.`,
        },
      ],
    });

    const raw = extractJson<RawJudge>(textOf(message));
    const sideA = normalizeSide(raw.sideA);
    const sideB = normalizeSide(raw.sideB);

    const margin = sideA.composite - sideB.composite;
    const leaning =
      Math.abs(margin) < 6
        ? "Evenly Balanced"
        : `Leaning ${margin > 0 ? body.sideALabel : body.sideBLabel}`;

    const scorecard: JudgeScorecard = {
      round: body.round,
      sideA,
      sideB,
      sideALabel: body.sideALabel,
      sideBLabel: body.sideBLabel,
      leaning,
      unsupportedCitations,
      integrity: unsupportedCitations.length === 0 ? "clean" : "warning",
    };

    return NextResponse.json(scorecard);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Judge node failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
