/**
 * Dual-engine peer verification (SERVER ONLY).
 *
 * Haiku drafts the response; Sonnet independently checks it against the
 * grounded dock / document excerpts and returns a verified / not-verified flag.
 */
import { createMessage, extractJson, SONNET, textOf } from "@/lib/anthropic";
import type { ContextChunk, KanoonJudgment } from "@/lib/types";

if (typeof window !== "undefined") {
  throw new Error(
    "SECURITY VIOLATION: src/lib/peer-verify.ts was imported into a client bundle."
  );
}

export interface PeerVerifyInput {
  /** What kind of text is being checked — used only in the prompt. */
  role: "persona brief" | "synthesis overview" | "courtroom argument";
  content: string;
  brief: string;
  precedents: KanoonJudgment[];
  chunks: ContextChunk[];
}

export interface PeerVerifyResult {
  /** True when the peer model confirms dock-grounded, non-fabricated legal claims. */
  peerVerified: boolean;
  reason: string;
}

function dockSummary(precedents: KanoonJudgment[]): string {
  if (precedents.length === 0) return "(empty dock)";
  return precedents
    .map((p) => `- tid=${p.tid} | ${p.title}`)
    .join("\n");
}

function chunkSummary(chunks: ContextChunk[]): string {
  if (chunks.length === 0) return "(none)";
  return chunks.map((c) => `- id=${c.id} | ${c.heading}`).join("\n");
}

/**
 * Ask Sonnet to verify a Haiku-authored response. Failures degrade to
 * peerVerified=false so the primary output still ships.
 */
export async function verifyWithPeerModel(
  input: PeerVerifyInput
): Promise<PeerVerifyResult> {
  const content = input.content.trim();
  if (content.length < 40) {
    return { peerVerified: false, reason: "Response too short to verify." };
  }

  try {
    const message = await createMessage({
      model: SONNET,
      max_tokens: 220,
      system: `You are a peer verification engine for CivicSync. Another model wrote a ${input.role}. You must independently check it.

PASS (verified=true) only if ALL of the following hold:
1. Every [[CITE:tid|...]] marker uses a tid that appears in the LEGAL DOCK below.
2. Every [[DOC:id|...]] marker uses an id that appears in the DOCUMENT EXCERPTS below.
3. The text does not invent case names, Act names, section numbers, or tids absent from the dock/excerpts.
4. Legal claims that cite authority are consistent with the dock titles/context provided.

FAIL (verified=false) if any citation is off-dock, any material legal claim is fabricated, or you cannot confirm grounding.

Respond with ONLY a JSON object:
{"verified":true|false,"reason":"one short sentence"}`,
      messages: [
        {
          role: "user",
          content: `POLICY / CASE BRIEF:
${input.brief.slice(0, 2000)}

LEGAL DOCK (allowed tids only):
${dockSummary(input.precedents)}

DOCUMENT EXCERPTS (allowed ids only):
${chunkSummary(input.chunks)}

TEXT TO VERIFY:
${content.slice(0, 4500)}

Return the JSON verdict now.`,
        },
      ],
    });

    const parsed = extractJson<{ verified?: boolean; reason?: string }>(textOf(message));
    return {
      peerVerified: parsed.verified === true,
      reason:
        typeof parsed.reason === "string" && parsed.reason.trim()
          ? parsed.reason.trim().slice(0, 240)
          : parsed.verified
            ? "Peer model confirmed dock grounding."
            : "Peer model could not confirm grounding.",
    };
  } catch (error) {
    console.warn(
      "[CivicSync] Peer verification failed:",
      error instanceof Error ? error.message : error
    );
    return {
      peerVerified: false,
      reason: "Peer verification unavailable.",
    };
  }
}
