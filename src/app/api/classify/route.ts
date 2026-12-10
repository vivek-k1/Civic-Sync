/**
 * POST /api/classify — Haiku utility pipeline + legal operating layer.
 *
 * The model proposes a domain and retrieval targets. Canonical Acts, forum,
 * limitation, and section-to-Act bindings are applied server-side so a
 * misnamed Code cannot poison the dock.
 */
import { NextResponse } from "next/server";
import { createMessage, textOf, tryExtractJson } from "@/lib/anthropic";
import { finalizeClassification, VALID_DOMAINS } from "@/lib/legal-ops";
import type { Classification } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SYSTEM_PROMPT = `You are the Civic-Sync classification node for Indian law.

Respond with ONLY a JSON object — no prose, no markdown fences:
{
  "domain": one of ${VALID_DOMAINS.join(" | ")},
  "coreActs": array of 1-4 full Indian statute names with year,
  "sections": array of 0-6 specific provisions (e.g. "Section 25F", "Article 21"),
  "keywords": array of 3-8 lowercase lexical search keywords,
  "summary": a polished case brief of 2-4 plain sentences,
  "confidence": number 0-1,
  "factsState": Indian State or UT if the narrative names a place, else "",
  "forum": {
    "kind": "labour_court|industrial_tribunal|civil_court|consumer_commission|high_court_writ|sessions_court|magistrate|ngt|family_court|revenue|unknown",
    "primary": "forum name with city/state if known",
    "procedure": "one sentence on how the matter is instituted",
    "whoFiles": "who files",
    "confidence": number 0-1
  },
  "limitation": {
    "period": "the statutory clock if you are certain, else \\"unknown — do not invent a number\\"",
    "startsFrom": "when the clock starts",
    "condonable": true|false|null,
    "statuteBasis": "named section if certain, else empty",
    "unknown": true|false
  }
}

Rules:
- Use exact short titles (Industrial Disputes Act, 1947 — never "Code of Industrial Relations").
- For labour disputes still use the 1947/1972 Acts unless the facts are expressly in a notified Labour Code jurisdiction.
- For offences on or after 1 July 2024 use Bharatiya Nyaya Sanhita, 2023 / BNSS / BSA, not IPC/CrPC/Evidence, unless the narrative is a pending old case.
- "summary" rewrites their notes into a clear, neutral brief. Do NOT invent facts.
- Only name statutes you are certain exist.
- Forum must match Indian procedure: labour = Labour Court/Industrial Tribunal (workman vs management), not criminal prosecution; consumer = District Commission first.
- If you are not certain of a limitation period, set unknown=true. Never invent "30-45 days to file".`;

export async function POST(request: Request) {
  let narrative: string;
  try {
    const body = (await request.json()) as { narrative?: string };
    narrative = (body.narrative ?? "").trim();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (narrative.length < 10) {
    return NextResponse.json(
      { error: "Narrative too short — provide at least 10 characters of context." },
      { status: 400 }
    );
  }

  try {
    const message = await createMessage({
      max_tokens: 1200,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: narrative.slice(0, 6000) }],
    });

    let parsed = tryExtractJson<Partial<Classification>>(textOf(message));
    if (!parsed) {
      const retry = await createMessage({
        max_tokens: 1200,
        system: SYSTEM_PROMPT,
        messages: [
          { role: "user", content: narrative.slice(0, 6000) },
          { role: "assistant", content: message.content },
          {
            role: "user",
            content:
              "Reply with ONLY the JSON object from the system prompt. No markdown fences, no prose.",
          },
        ],
      });
      parsed = tryExtractJson<Partial<Classification>>(textOf(retry));
    }
    if (!parsed) {
      return NextResponse.json(
        { error: "Could not classify this narrative. Add a place, parties, and what happened." },
        { status: 502 }
      );
    }
    const classification = finalizeClassification(parsed, narrative);
    return NextResponse.json(classification);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Classification failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
