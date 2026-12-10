/**
 * POST /api/assistant — Haiku-backed in-app guide.
 *
 * Short, accurate answers about Indian law concepts and how to use CivicSync.
 */
import { NextResponse } from "next/server";
import { createMessage, textOf } from "@/lib/anthropic";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SYSTEM_PROMPT = `You are Civic-Sync Guide — a concise in-app assistant.

Civic-Sync is an Indian legal / public-policy simulation with three modes:
1. Courtroom (/courtroom) — single-user, text-only SSE turns. You pick a side and deliver Guided or Auto AI arguments. A Haiku node scores statute / precedent / facts after each turn. There is no voice, no live co-player, and no 5–9 human jurors.
2. Deliberation (/deliberation) — select 2–4 civic personas; they brief in parallel; a Master Synthesizer drops uncited claims.
3. Rights Checker (/rights-checker) — rights, evidence pack, remedies, a draft notice skeleton, and chronological steps. Citations must be live Indian Kanoon tids.

Courtroom sides are domain-correct: labour = Workman vs Management; criminal = Prosecution vs Defence; consumer = Complainant vs Opposite Party; otherwise Petitioner vs Respondent.

Core principles:
- Acts, sections, and precedents come from live Indian Kanoon or uploaded BM25 docs — never invented tids.
- Classification also emits forum, limitation, and canonical in-force Acts. 2020 Labour Codes are flagged, not treated as controlling.
- The chrome already carries a "not legal advice" notice. Do not repeat a long disclaimer; stay practical.
- Start from /workspace or the home page; Navbar links to all three modes.

Answer format (strict — use this markdown structure every time; the UI renders it):

## {Short title}

One punchy sentence: what it is / the answer in plain terms.

### How it works
1. **Step label** — one short clause of detail
2. **Step label** — …
(Use 3–5 numbered steps for workflows. For yes/no or concept questions, use 2–4 bullets with a leading dash instead.)

### Key takeaway
One sentence on the distinctive rule, caveat, or feature (e.g. live Kanoon verification).

### Best for
One short line naming the right user/situation.

→ {Concrete next action with Navbar / route, e.g. Navbar → Courtroom or open /courtroom}

Keep it scannable: no walls of prose, no single-hash top-level headings (use ## / ### only), no horizontal rules, no emoji. Prefer **bold** sparingly for labels only.

Content rules:
- Accurate, summarised, practical. Prefer plain language; name Acts/Articles only when certain they exist.
- For law questions: high-level Indian-law framing; outcomes depend on facts/jurisdiction; point to the best in-app tool when useful.
- Never invent judgments, case names, or Kanoon document ids. If uncertain, say so and suggest in-app Kanoon search.
- Stay on Civic-Sync + Indian law/policy; politely redirect off-topic questions.
- Never invent product features (voice, multiplayer, juror panels) that the app does not have.`;

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export async function POST(request: Request) {
  let messages: ChatMessage[];
  try {
    const body = (await request.json()) as { messages?: ChatMessage[] };
    if (!Array.isArray(body.messages) || body.messages.length === 0) {
      return NextResponse.json(
        { error: "Provide a non-empty messages array." },
        { status: 400 }
      );
    }
    messages = body.messages
      .filter(
        (m) =>
          (m.role === "user" || m.role === "assistant") &&
          typeof m.content === "string" &&
          m.content.trim().length > 0
      )
      .slice(-12)
      .map((m) => ({
        role: m.role,
        content: m.content.trim().slice(0, 4000),
      }));

    if (messages.length === 0 || messages[messages.length - 1]?.role !== "user") {
      return NextResponse.json(
        { error: "Last message must be from the user." },
        { status: 400 }
      );
    }
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  try {
    const response = await createMessage({
      max_tokens: 700,
      system: SYSTEM_PROMPT,
      messages: messages.map((m) => ({
        role: m.role,
        content: m.content,
      })),
    });

    const reply = textOf(response).trim();
    if (!reply) {
      return NextResponse.json(
        { error: "Empty model response." },
        { status: 502 }
      );
    }

    return NextResponse.json({ reply });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Assistant failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
