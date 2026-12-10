/**
 * POST /api/rights — Deterministic Rights Checker.
 *
 * Sonnet runs an agentic tool-calling loop: it issues boolean queries through
 * the server-side Kanoon proxy tool, inspects real judgments, then emits a
 * strict chronological escalation checklist. Every step's citations are
 * post-validated against the set of tids actually returned by the live API —
 * any tid Sonnet did not receive from the tool is stripped, guaranteeing zero
 * fabricated hyperlinks.
 */
import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { createMessage, extractJson } from "@/lib/anthropic";
import { searchKanoon, kanoonDocUrl } from "@/lib/kanoon";
import { finalizeClassification } from "@/lib/legal-ops";
import { canonicalizeActs } from "@/lib/statute-registry";
import type {
  CitizenRight,
  DraftNotice,
  EvidenceItem,
  KanoonJudgment,
  RemedyItem,
  RightsResponse,
  RightsStep,
} from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 180;

const SEARCH_TOOL: Anthropic.Tool = {
  name: "search_indian_kanoon",
  description:
    "Search the live Indian Kanoon database for BOTH statutes/sections (add doctypes:laws) AND case judgments. Supports boolean connectors ANDD / ORR. Returns verified documents with tid ids. Call this 2-4 times: at least one statutes query and one case-law query before answering.",
  input_schema: {
    type: "object",
    properties: {
      query: {
        type: "string",
        description:
          'Focused boolean search. For Acts/sections use doctypes:laws, e.g. \'"Information Technology Act, 2000" doctypes:laws\' or \'"Section 43A" ANDD "Information Technology Act" doctypes:laws\'. For judgments omit doctypes:laws, e.g. \'"Consumer Protection Act" ANDD (privacy ORR consent)\'.',
      },
    },
    required: ["query"],
  },
};

const SYSTEM_PROMPT = `You are the CivicSync Rights Checker for Indian law. A citizen describes an active problem. Your job:

1. Use the search_indian_kanoon tool (2-4 focused queries) to ground your answer in BOTH live statutes/sections (doctypes:laws) AND judgments. Always retrieve the relevant Act/section text before relying on case law.
2. Then respond with ONLY a JSON object (no prose, no fences):
{
  "situation": "one plain-language sentence restating the citizen's problem",
  "domain": "CIVIL|CRIMINAL|LABOUR|CONSUMER|CONSTITUTIONAL|ENVIRONMENTAL|PROPERTY|FAMILY",
  "statutes": ["exact statute names with year that genuinely apply"],
  "rights": [
    {
      "title": "short name of the legal right the citizen holds",
      "explanation": "2-3 plain sentences: what they are entitled to demand, from whom, and why — BEFORE any how-to steps",
      "basis": "exact statute/section or verified case title+tid that supports this right; empty string if none verified"
    }
  ],
  "steps": [
    {
      "order": 1,
      "title": "short imperative action title",
      "description": "2-3 sentences of plain, non-jargon instructions a layperson can execute today",
      "authority": "the office/forum to approach (e.g. 'Labour Court, Pune', 'District Consumer Commission')",
      "timeframe": "when THIS ACTION can be done — see TIMEFRAME RULES below",
      "citations": [{"title": "case title", "tid": 12345}]
    }
  ],
  "evidence": [
    {
      "title": "document name",
      "why": "why this document matters to the claim",
      "typicallyHeldBy": "employee / employer / landlord / police / etc."
    }
  ],
  "remedies": [
    {
      "title": "relief name",
      "description": "what winning looks like",
      "quantumHint": "formula if statutory (e.g. gratuity 15 days wages × years / 26) or \\"unknown — do not invent\\"",
      "basis": "Act/section if verified"
    }
  ],
  "draft": {
    "kind": "legal_notice|conciliation_application|consumer_complaint|other",
    "title": "short heading",
    "body": "a one-page skeleton notice or application. Placeholders in [SQUARE BRACKETS]. Cite only docked Acts. This is a template, not a signed pleading."
  }
}

HARD RULES:
- RIGHTS FIRST: Populate "rights" with 3-6 concrete entitlements the citizen already has under Indian law for this situation. This is the core of a rights checker — do not skip it or bury it inside steps.
- Each right must be specific (e.g. "Right to refund of security deposit", "Right to a written reply within a statutory period") — not vague slogans.
- Steps come AFTER rights and must be strictly chronological: informal resolution → written notice → statutory forum → appellate escalation.
- 4-7 steps total. Plain language only — a non-lawyer must understand every word.
- "citations" may ONLY contain tids that the search tool actually returned to you (statute OR judgment). If nothing relevant surfaced for a step, use an empty array. NEVER invent a tid, Act, section, or case title.
- In "statutes" and right "basis" fields, only name Acts/sections that the tool actually returned (or that you are certain exist as named legislation). Prefer grounding basis in a returned tid when available.

TIMEFRAME RULES (anti-hallucination — critical):
- timeframe = how soon the citizen can COMPLETE THAT STEP (filing, sending, approaching), NOT how long a court/forum may take to decide the case.
- Filing a petition, FIR, notice, or complaint is typically "same day once documents are ready" or "within a few days of preparing papers" — NEVER invent "30-45 days to file".
- Do NOT invent processing delays, hearing wait times, or resolution windows unless a specific statute sets a hard deadline you can name (e.g. "reply expected within 30 days of notice under the Consumer Protection Act, 2019" — only if you are certain of that provision).
- If no statutory clock applies, use honest action windows: "same day", "within 1–3 days of drafting", "immediately after notice period expires".
- Prefer "no fixed statutory deadline — file when ready" over a made-up number.
- Never pad timeframes to sound "realistic". Underestimate of wait is better than invented delay.`;

export async function POST(request: Request) {
  let problem: string;
  try {
    const body = (await request.json()) as { problem?: string };
    problem = (body.problem ?? "").trim();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (problem.length < 10) {
    return NextResponse.json(
      { error: "Describe your situation in at least 10 characters." },
      { status: 400 }
    );
  }

  try {
    // Every tid the live API actually returned — the validation universe.
    const verifiedDocs = new Map<number, KanoonJudgment>();
    let anySearchGrounded = false;

    const messages: Anthropic.MessageParam[] = [{ role: "user", content: problem.slice(0, 4000) }];

    let response = await createMessage({
      max_tokens: 2400,
      system: SYSTEM_PROMPT,
      tools: [SEARCH_TOOL],
      messages,
    });

    // Agentic tool loop — bounded to 5 hops (statute + judgment searches).
    for (let hop = 0; hop < 5 && response.stop_reason === "tool_use"; hop++) {
      const toolUses = response.content.filter(
        (block): block is Anthropic.ToolUseBlock => block.type === "tool_use"
      );

      const toolResults: Anthropic.ToolResultBlockParam[] = [];
      for (const toolUse of toolUses) {
        const query = String((toolUse.input as { query?: string }).query ?? "");
        const kind = /doctypes\s*:\s*laws/i.test(query) ? "statute" : "judgment";
        const result = await searchKanoon(query, 0, 6, kind);
        if (result.grounded) anySearchGrounded = true;
        for (const doc of result.results) verifiedDocs.set(doc.tid, doc);

        toolResults.push({
          type: "tool_result",
          tool_use_id: toolUse.id,
          content: JSON.stringify(
            result.grounded
              ? result.results.map((r) => ({
                  tid: r.tid,
                  title: r.title,
                  court: r.court,
                  date: r.date,
                  kind: r.kind ?? kind,
                  snippet: r.snippet.slice(0, 260),
                }))
              : { error: result.error ?? "No results found." }
          ),
        });
      }

      messages.push({ role: "assistant", content: response.content });
      messages.push({ role: "user", content: toolResults });

      response = await createMessage({
        max_tokens: 2400,
        system: SYSTEM_PROMPT,
        tools: [SEARCH_TOOL],
        messages,
      });
    }

    const finalText = response.content
      .filter((block): block is Anthropic.TextBlock => block.type === "text")
      .map((block) => block.text)
      .join("\n");

    const raw = extractJson<Partial<RightsResponse>>(finalText);

    // Post-validation: strip any citation whose tid was not returned live.
    const rights: CitizenRight[] = (Array.isArray(raw.rights) ? raw.rights : [])
      .slice(0, 8)
      .map((right) => ({
        title: String(right?.title ?? "").trim(),
        explanation: String(right?.explanation ?? "").trim(),
        basis: String(right?.basis ?? "").trim(),
      }))
      .filter((right) => right.title.length > 0 && right.explanation.length > 0);

    const steps: RightsStep[] = (Array.isArray(raw.steps) ? raw.steps : [])
      .slice(0, 8)
      .map((step, index) => ({
        order: index + 1,
        title: String(step?.title ?? `Step ${index + 1}`),
        description: String(step?.description ?? ""),
        authority: String(step?.authority ?? ""),
        timeframe: String(step?.timeframe ?? ""),
        citations: (Array.isArray(step?.citations) ? step.citations : [])
          .filter((citation) => verifiedDocs.has(Number(citation?.tid)))
          .map((citation) => {
            const doc = verifiedDocs.get(Number(citation.tid))!;
            return { title: doc.title, tid: doc.tid, url: kanoonDocUrl(doc.tid) };
          }),
      }));

    const classified = finalizeClassification(
      {
        domain: raw.domain,
        coreActs: Array.isArray(raw.statutes) ? raw.statutes.map(String) : [],
        sections: [],
        keywords: [],
        summary: String(raw.situation ?? ""),
        confidence: 0.7,
      },
      problem
    );

    const canonical = canonicalizeActs(
      Array.isArray(raw.statutes) ? raw.statutes.map(String) : classified.coreActs
    );
    const statutes = canonical
      .filter((a) => a.inForce)
      .map((a) => a.shortTitle)
      .slice(0, 6);

    const verifiedTids = [...verifiedDocs.keys()];
    const evidence: EvidenceItem[] = (Array.isArray(raw.evidence) ? raw.evidence : [])
      .slice(0, 8)
      .map((item) => ({
        title: String(item?.title ?? "").trim(),
        why: String(item?.why ?? "").trim(),
        typicallyHeldBy: String(item?.typicallyHeldBy ?? "").trim(),
      }))
      .filter((item) => item.title.length > 0);

    const remedies: RemedyItem[] = (Array.isArray(raw.remedies) ? raw.remedies : [])
      .slice(0, 6)
      .map((item) => ({
        title: String(item?.title ?? "").trim(),
        description: String(item?.description ?? "").trim(),
        quantumHint: String(item?.quantumHint ?? "unknown — do not invent").trim(),
        basis: String(item?.basis ?? "").trim(),
      }))
      .filter((item) => item.title.length > 0);

    const draftRaw = raw.draft;
    const draft: DraftNotice | undefined =
      draftRaw && typeof draftRaw === "object" && String(draftRaw.body ?? "").trim().length > 40
        ? {
            kind:
              draftRaw.kind === "conciliation_application" ||
              draftRaw.kind === "consumer_complaint" ||
              draftRaw.kind === "legal_notice"
                ? draftRaw.kind
                : "other",
            title: String(draftRaw.title ?? "Draft template").trim(),
            body: String(draftRaw.body).trim().slice(0, 4000),
            basedOnTids: (Array.isArray(draftRaw.basedOnTids) ? draftRaw.basedOnTids : verifiedTids)
              .map(Number)
              .filter((tid) => verifiedDocs.has(tid))
              .slice(0, 8),
          }
        : undefined;

    const payload: RightsResponse = {
      situation: String(raw.situation ?? problem.slice(0, 180)),
      domain: classified.domain,
      statutes,
      rights,
      steps,
      grounded: anySearchGrounded,
      forum: classified.forum,
      limitation: classified.limitation,
      evidence,
      remedies,
      draft,
      flaggedCodes: classified.flaggedCodes,
    };

    return NextResponse.json(payload);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Rights checker failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
