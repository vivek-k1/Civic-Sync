/**
 * POST /api/deliberate — Omni-mode deliberation orchestrator (SSE).
 *
 * Mode A (courtroom): alternating adversarial argument turns streamed token
 * by token from Sonnet, each grounded against the live Kanoon precedent dock
 * and BM25-retrieved policy chunks, with server-side citation validation.
 *
 * Mode B (deliberation): 2–4 persona briefs generated in parallel, then a
 * Master Synthesizer node cross-verifies and streams a cohesive overview,
 * dropping uncited claims.
 *
 * Ephemeral state matrix: everything lives in request scope. When the stream
 * closes, all grounding data, transcripts, and buffers are released — the only
 * durable copy is the client's Zustand store.
 */
import { createMessage, streamMessage } from "@/lib/anthropic";
import { fetchPrecedentDock } from "@/lib/kanoon";
import { BM25Index } from "@/lib/bm25";
import { extractCitations, hasUngrounded, retainGroundedCitations } from "@/lib/citations";
import { verifyWithPeerModel } from "@/lib/peer-verify";
import { courtroomPairFor, personaById } from "@/lib/personas";
import { stripMarkdown } from "@/lib/utils";
import type {
  AgentPersona,
  ContextChunk,
  CourtroomSide,
  DeliberateEvent,
  DeliberateRequest,
  KanoonJudgment,
  PersonaBrief,
} from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const encoder = new TextEncoder();

function sseFrame(event: DeliberateEvent): Uint8Array {
  return encoder.encode(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
}

/* ───────────────────────── Grounding context builders ─────────────────────── */

function dockBlock(precedents: KanoonJudgment[]): string {
  const statutes = precedents.filter((p) => p.kind === "statute");
  const judgments = precedents.filter((p) => p.kind !== "statute");

  if (precedents.length === 0) {
    return "LEGAL GROUNDING DOCK: EMPTY — live Kanoon grounding is unavailable. You MUST NOT cite any Act, section, or case law. Argue from the uploaded document excerpts only.";
  }

  const statuteRows =
    statutes.length === 0
      ? "(none retrieved)"
      : statutes
          .map(
            (p) =>
              `- tid=${p.tid} | ${p.title} | ${p.court}${p.date ? ` | ${p.date}` : ""}\n  Context: ${p.snippet.slice(0, 320)}`
          )
          .join("\n");

  const judgmentRows =
    judgments.length === 0
      ? "(none retrieved)"
      : judgments
          .map(
            (p) =>
              `- tid=${p.tid} | ${p.title} | ${p.court}${p.date ? ` | ${p.date}` : ""}\n  Context: ${p.snippet.slice(0, 320)}`
          )
          .join("\n");

  return `LEGAL GROUNDING DOCK (the ONLY Acts, sections, and case law you may cite — every entry is a verified Indian Kanoon record):

STATUTES & SECTIONS (doctypes:laws):
${statuteRows}

CASE LAW / JUDGMENTS:
${judgmentRows}`;
}

function chunkBlock(chunks: ContextChunk[]): string {
  if (chunks.length === 0) return "UPLOADED DOCUMENT EXCERPTS: none provided.";
  const rows = chunks
    .map((c) => `- id=${c.id} | ${c.path.join(" › ") || c.heading}\n  ${c.rawText.slice(0, 420)}`)
    .join("\n");
  return `UPLOADED DOCUMENT EXCERPTS (retrieved via hierarchical BM25 — cite with [[DOC:id|heading]]):\n${rows}`;
}

const CITATION_RULES = `CITATION PROTOCOL (zero-hallucination — strictly enforced by a validator):
- Cite a statute, section, OR judgment ONLY if its tid appears in the LEGAL GROUNDING DOCK, using exactly: [[CITE:tid|Short Title]] — copy the tid digits from the dock rows.
- Prefer citing the matching STATUTE / SECTION entry when arguing statutory rights or duties; use CASE LAW entries for precedent.
- Cite an uploaded document excerpt ONLY if its id appears above, using exactly: [[DOC:id|Heading]]
- NEVER invent an Act name, section number, case name, or tid not listed. If it is not on the dock, write plain prose without a marker.
- Weave 2-4 dock citations naturally when the dock has relevant entries — these render as clickable dock citation pills.`;

/* ───────────────────────────── Streaming helpers ──────────────────────────── */

async function streamCounsel(
  system: string,
  userContent: string,
  maxTokens: number,
  onDelta: (delta: string) => void
): Promise<string> {
  return streamMessage(
    {
      max_tokens: maxTokens,
      system,
      messages: [{ role: "user", content: userContent }],
    },
    onDelta
  );
}

/* ─────────────────────────────── Mode A: trial ────────────────────────────── */

interface TurnPlan {
  side: CourtroomSide;
  persona: AgentPersona;
  round: number;
}

function courtroomSystem(
  persona: AgentPersona,
  opponent: AgentPersona,
  brief: string,
  precedents: KanoonJudgment[],
  chunks: ContextChunk[]
): string {
  return `You are ${persona.label} in a simulated Indian courtroom. ${persona.description}
Your opposing counsel is ${opponent.label}.

CASE BRIEF:
${brief}

${dockBlock(precedents)}

${chunkBlock(chunks)}

${CITATION_RULES}

ARGUMENT DISCIPLINE:
- 140-220 words. Forceful, precise, courtroom register — address the Bench ("My Lords" / "Your Honour").
- Directly rebut your opponent's most recent contention before advancing your own.
- Anchor every legal proposition in a dock citation or document excerpt; concede nothing without cost.
- Plain paragraphs only. No headings, no bullet lists, no markdown.
- Never use asterisks or underscores for emphasis (no **bold**, no *italics*). Do not open with a title line.`;
}

async function runCourtroom(
  body: DeliberateRequest,
  precedents: KanoonJudgment[],
  retrievedChunks: ContextChunk[],
  send: (event: DeliberateEvent) => void
): Promise<void> {
  const pair = courtroomPairFor(body.classification.domain);
  const rounds = Math.min(Math.max(body.rounds ?? 2, 1), 4);

  const plan: TurnPlan[] = [];
  for (let round = 1; round <= rounds; round++) {
    plan.push({ side: "sideA", persona: pair.sideA, round });
    plan.push({ side: "sideB", persona: pair.sideB, round });
  }

  const transcript: Array<{ label: string; content: string }> = [];

  for (let i = 0; i < plan.length; i++) {
    const { side, persona, round } = plan[i];
    const opponent = side === "sideA" ? pair.sideB : pair.sideA;
    const turnId = `turn_${round}_${side}`;

    send({
      type: "turn_start",
      turnId,
      round,
      side,
      personaId: persona.id,
      personaLabel: persona.label,
      color: persona.color,
    });

    const history =
      transcript.length === 0
        ? "You open the proceedings. No arguments have been made yet."
        : `TRANSCRIPT SO FAR:\n${transcript
            .map((t) => `${t.label}:\n${t.content}`)
            .join("\n\n")}`;

    const instruction =
      i === plan.length - 1
        ? `Deliver your CLOSING argument for round ${round}. Consolidate your strongest grounded points.`
        : `Deliver your argument for round ${round}.`;

    const raw = await streamCounsel(
      courtroomSystem(persona, opponent, body.brief, precedents, retrievedChunks),
      `${history}\n\n${instruction}`,
      750,
      (delta) => send({ type: "token", turnId, delta })
    );
    const content = retainGroundedCitations(stripMarkdown(raw), {
      precedents,
      chunks: retrievedChunks,
    });

    const citations = extractCitations(content, { precedents, chunks: retrievedChunks });
    const peer = await verifyWithPeerModel({
      role: "courtroom argument",
      content,
      brief: body.brief,
      precedents,
      chunks: retrievedChunks,
    });
    transcript.push({ label: persona.label, content });

    send({
      type: "turn_complete",
      turnId,
      content,
      citations,
      hasUngroundedCitations: hasUngrounded(citations),
      peerVerified: peer.peerVerified,
    });
  }
}

/* ─────────────────────────── Mode B: deliberation ─────────────────────────── */

function personaSystem(
  persona: AgentPersona,
  brief: string,
  precedents: KanoonJudgment[],
  chunks: ContextChunk[]
): string {
  return `You are the "${persona.label}" perspective node in a civic policy deliberation panel. ${persona.description}

POLICY / DILEMMA UNDER REVIEW:
${brief}

${dockBlock(precedents)}

${chunkBlock(chunks)}

${CITATION_RULES}

BRIEF DISCIPLINE:
- 120-180 words evaluating the policy strictly through your persona's lived stakes.
- Name concrete impacts (costs, rights, enforcement burdens) — no generic platitudes.
- Ground legal claims in dock citations or document excerpts; unverifiable claims will be dropped by the synthesizer.
- Plain paragraphs only. No headings, no markdown.
- Never use asterisks or underscores for emphasis (no **bold**, no *italics*).
- Do not open with a title such as "UNIVERSITY STUDENT PERSPECTIVE BRIEF" — the UI already labels your persona. Begin directly with substance.`;
}

async function runDeliberation(
  body: DeliberateRequest,
  precedents: KanoonJudgment[],
  retrievedChunks: ContextChunk[],
  send: (event: DeliberateEvent) => void
): Promise<void> {
  const personas = (body.personaIds ?? [])
    .map(personaById)
    .filter((persona): persona is AgentPersona => Boolean(persona))
    .slice(0, 4);

  if (personas.length < 2) {
    throw new Error("Deliberation mode requires 2-4 selected personas.");
  }

  // Parallel persona evaluation — emit each brief the moment it resolves.
  const briefPromises = personas.map(async (persona) => {
    const message = await createMessage({
      max_tokens: 600,
      system: personaSystem(persona, body.brief, precedents, retrievedChunks),
      messages: [
        { role: "user", content: "Deliver your persona brief on this policy now." },
      ],
    });
    const content = retainGroundedCitations(
      stripMarkdown(
        message.content
          .filter((block) => block.type === "text")
          .map((block) => (block.type === "text" ? block.text : ""))
          .join("")
      ),
      { precedents, chunks: retrievedChunks }
    );

    const citations = extractCitations(content, { precedents, chunks: retrievedChunks });
    const peer = await verifyWithPeerModel({
      role: "persona brief",
      content,
      brief: body.brief,
      precedents,
      chunks: retrievedChunks,
    });

    const personaBrief: PersonaBrief = {
      personaId: persona.id,
      personaLabel: persona.label,
      color: persona.color,
      content,
      citations,
      peerVerified: peer.peerVerified,
    };
    send({ type: "persona_complete", brief: personaBrief });
    return personaBrief;
  });

  const briefs = await Promise.all(briefPromises);

  // Master Synthesizer node — cross-verify, drop uncited claims, unify.
  send({ type: "synthesis_start" });

  const synthesisSystem = `You are the Master Synthesizer node. You receive parallel persona briefs on a policy and must compile ONE cohesive overview.

${dockBlock(precedents)}

${chunkBlock(retrievedChunks)}

CROSS-VERIFICATION PROTOCOL:
- Prefer dock citations: when a claim matches a dock entry, cite it with the EXACT tid from the LEGAL GROUNDING DOCK using [[CITE:tid|Short Title]].
- Emit [[DOC:id|...]] only for ids listed in DOCUMENT EXCERPTS.
- Never invent tids. If no dock entry fits, write plain prose (e.g. "Article 15") with NO citation marker.
- Aim for 2–6 dock citation pills in the overview when the dock has matching statutes or cases.

OUTPUT SHAPE (plain text, use these exact section headers on their own lines):
CONSENSUS: where the perspectives align (2-4 sentences).
TENSIONS: the sharpest conflicts between perspectives and who bears the cost (2-4 sentences).
RECOMMENDATIONS: 2-4 concrete, actionable adjustments to the policy, each on its own line starting with "• ".
Do not wrap section headers or body text in asterisks or other markdown.`;

  const briefsPayload = briefs
    .map((b) => `─── ${b.personaLabel} ───\n${b.content}`)
    .join("\n\n");

  const synthesisContent = retainGroundedCitations(
    stripMarkdown(
      await streamCounsel(
        synthesisSystem,
        `PARALLEL PERSONA BRIEFS:\n\n${briefsPayload}\n\nCompile the cross-verified overview now.`,
        1100,
        (delta) => send({ type: "synthesis_token", delta })
      )
    ),
    { precedents, chunks: retrievedChunks }
  );

  const synthesisCitations = extractCitations(synthesisContent, {
    precedents,
    chunks: retrievedChunks,
  });
  const peer = await verifyWithPeerModel({
    role: "synthesis overview",
    content: synthesisContent,
    brief: body.brief,
    precedents,
    chunks: retrievedChunks,
  });

  send({
    type: "synthesis_complete",
    content: synthesisContent,
    citations: synthesisCitations,
    peerVerified: peer.peerVerified,
  });
}

/* ────────────────────────────────── Route ─────────────────────────────────── */

export async function POST(request: Request) {
  let body: DeliberateRequest;
  try {
    body = (await request.json()) as DeliberateRequest;
  } catch {
    return new Response("Invalid JSON body.", { status: 400 });
  }

  if (!body.brief || body.brief.trim().length < 10) {
    return new Response("Brief too short.", { status: 400 });
  }
  if (!body.classification) {
    return new Response("Missing classification payload.", { status: 400 });
  }

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: DeliberateEvent) => controller.enqueue(sseFrame(event));

      try {
        // 1 — Grounding: live Kanoon precedent dock.
        const dock = await fetchPrecedentDock(body.classification);
        send({
          type: "dock",
          precedents: dock.results,
          grounded: dock.grounded,
          query: dock.query,
        });

        // 2 — Grounding: hierarchical BM25 over ephemeral uploaded chunks.
        let retrievedChunks: ContextChunk[] = [];
        if (body.chunks && body.chunks.length > 0) {
          const index = new BM25Index(
            body.chunks.map((chunk) => ({ id: chunk.id, text: chunk.text, meta: chunk }))
          );
          const query = [body.brief, ...body.classification.keywords].join(" ");
          retrievedChunks = index
            .search(query, 6)
            .map((hit) => hit.doc.meta as ContextChunk);
        }

        // 3 — Deliberate.
        if (body.mode === "courtroom") {
          await runCourtroom(body, dock.results, retrievedChunks, send);
        } else {
          await runDeliberation(body, dock.results, retrievedChunks, send);
        }

        send({ type: "done" });
      } catch (error) {
        send({
          type: "error",
          message: error instanceof Error ? error.message : "Deliberation engine failed.",
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
