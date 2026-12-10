/**
 * POST /api/courtroom-turn — Single interactive adversarial turn (SSE).
 *
 * User picks a domain-correct side (workman/management, prosecution/defence, …), optionally supplies
 * argument points, then chooses guided (AI expands notes) or auto (AI invents).
 * One turn only — the client orchestrates switching sides between calls.
 */
import { streamMessage } from "@/lib/anthropic";
import { BM25Index } from "@/lib/bm25";
import { extractCitations, hasUngrounded, retainGroundedCitations } from "@/lib/citations";
import { verifyWithPeerModel } from "@/lib/peer-verify";
import { courtroomPairFor } from "@/lib/personas";
import { stripMarkdown } from "@/lib/utils";
import type {
  AgentPersona,
  ContextChunk,
  CourtroomTurnRequest,
  DeliberateEvent,
  KanoonJudgment,
} from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const encoder = new TextEncoder();

function sseFrame(event: DeliberateEvent): Uint8Array {
  return encoder.encode(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
}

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
- Cite a statute, section, OR judgment ONLY if its tid appears in the LEGAL GROUNDING DOCK, using exactly: [[CITE:tid|Short Title]]
- Prefer citing the matching STATUTE / SECTION entry when arguing statutory rights or duties; use CASE LAW entries for precedent.
- Cite an uploaded document excerpt ONLY if its id appears above, using exactly: [[DOC:id|Heading]]
- NEVER invent an Act name, section number, case name, or tid not listed. Uncited assertions of law are treated as fabrication and penalized.
- Weave 1-3 citations naturally — cover both statute and precedent when both are docked.`;

function courtroomSystem(
  persona: AgentPersona,
  opponent: AgentPersona,
  brief: string,
  precedents: KanoonJudgment[],
  chunks: ContextChunk[],
  classification?: CourtroomTurnRequest["classification"]
): string {
  const forumLine = classification?.forum
    ? `FORUM: ${classification.forum.primary}. ${classification.forum.procedure} Who files: ${classification.forum.whoFiles}. ${classification.forum.territorialNote}`
    : "";
  const limitationLine = classification?.limitation
    ? `LIMITATION: ${classification.limitation.period}. ${classification.limitation.warning ?? ""}`
    : "";
  const flagged =
    classification?.flaggedCodes?.length
      ? `NOT IN FORCE (do not argue these as controlling): ${classification.flaggedCodes.map((c) => c.title).join("; ")}`
      : "";

  return `You are ${persona.label} in a simulated Indian courtroom. ${persona.description}
Your opposing counsel is ${opponent.label}.

CASE BRIEF:
${brief}

${forumLine}
${limitationLine}
${flagged}

${dockBlock(precedents)}

${chunkBlock(chunks)}

${CITATION_RULES}

ARGUMENT DISCIPLINE:
- 140-220 words. Forceful, precise, courtroom register — address the Bench ("My Lords" / "Your Honour").
- Directly rebut your opponent's most recent contention before advancing your own when a transcript exists.
- Anchor every legal proposition in a dock citation or document excerpt; concede nothing without cost.
- Plain paragraphs only. No headings, no bullet lists, no markdown.
- Never use asterisks or underscores for emphasis (no **bold**, no *italics*). Do not open with a title line.
- Do NOT invent facts absent from the case brief, user notes, dock, or uploaded excerpts.`;
}

async function streamCounsel(
  system: string,
  userContent: string,
  onDelta: (delta: string) => void
): Promise<string> {
  return streamMessage(
    {
      max_tokens: 750,
      system,
      messages: [{ role: "user", content: userContent }],
    },
    onDelta
  );
}

export async function POST(request: Request) {
  let body: CourtroomTurnRequest;
  try {
    body = (await request.json()) as CourtroomTurnRequest;
  } catch {
    return new Response("Invalid JSON body.", { status: 400 });
  }

  if (!body.brief || body.brief.trim().length < 10) {
    return new Response("Brief too short.", { status: 400 });
  }
  if (!body.classification || !body.side || !body.turnId) {
    return new Response("Missing classification, side, or turnId.", { status: 400 });
  }
  if (body.argueMode === "guided" && !(body.userNotes ?? "").trim()) {
    return new Response("Guided mode requires your argument points.", { status: 400 });
  }

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: DeliberateEvent) => controller.enqueue(sseFrame(event));

      try {
        const pair = courtroomPairFor(body.classification.domain);
        const persona = body.side === "sideA" ? pair.sideA : pair.sideB;
        const opponent = body.side === "sideA" ? pair.sideB : pair.sideA;
        const precedents = Array.isArray(body.precedents) ? body.precedents : [];

        let retrievedChunks: ContextChunk[] = [];
        if (body.chunks && body.chunks.length > 0) {
          const index = new BM25Index(
            body.chunks.map((chunk) => ({ id: chunk.id, text: chunk.text, meta: chunk }))
          );
          const query = [body.brief, ...body.classification.keywords, body.userNotes ?? ""].join(
            " "
          );
          retrievedChunks = index
            .search(query, 6)
            .map((hit) => hit.doc.meta as ContextChunk);
        }

        const turnId = body.turnId;
        const round = Math.max(1, body.round || 1);

        send({
          type: "turn_start",
          turnId,
          round,
          side: body.side,
          personaId: persona.id,
          personaLabel: persona.label,
          color: persona.color,
        });

        const prior = Array.isArray(body.transcript) ? body.transcript : [];
        const history =
          prior.length === 0
            ? "You open the proceedings. No arguments have been made yet."
            : `TRANSCRIPT SO FAR:\n${prior
                .map((t) => `${t.personaLabel}:\n${t.content}`)
                .join("\n\n")}`;

        const notes = (body.userNotes ?? "").trim();
        const instruction =
          body.argueMode === "guided"
            ? `GUIDED MODE — The litigant supplied these argument points. Expand and refine them into a polished oral submission in your counsel voice. Preserve their intended substance and priorities; strengthen legal framing and dock citations. Do not contradict their points or invent new factual claims.

USER ARGUMENT POINTS:
${notes}

${history}

Deliver the refined courtroom argument now.`
            : `AUTO MODE — Craft a forceful courtroom argument for this turn as ${persona.label}.${
                notes
                  ? `\n\nOptional user hints to incorporate if consistent with the brief:\n${notes}`
                  : ""
              }

${history}

Deliver your argument for round ${round} now.`;

        const content = retainGroundedCitations(
          stripMarkdown(
            await streamCounsel(
              courtroomSystem(persona, opponent, body.brief, precedents, retrievedChunks, body.classification),
              instruction,
              (delta) => send({ type: "token", turnId, delta })
            )
          ),
          { precedents, chunks: retrievedChunks }
        );

        const citations = extractCitations(content, {
          precedents,
          chunks: retrievedChunks,
        });
        const peer = await verifyWithPeerModel({
          role: "courtroom argument",
          content,
          brief: body.brief,
          precedents,
          chunks: retrievedChunks,
        });

        send({
          type: "turn_complete",
          turnId,
          content,
          citations,
          hasUngroundedCitations: hasUngrounded(citations),
          peerVerified: peer.peerVerified,
        });
        send({ type: "done" });
      } catch (error) {
        send({
          type: "error",
          message: error instanceof Error ? error.message : "Courtroom turn failed.",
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
