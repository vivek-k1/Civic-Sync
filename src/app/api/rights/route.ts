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
import { createMessage, textOf, tryExtractJson } from "@/lib/anthropic";
import { searchKanoon, kanoonDocUrl } from "@/lib/kanoon";
import { finalizeClassification } from "@/lib/legal-ops";
import { canonicalizeActs } from "@/lib/statute-registry";
import { composeRightsSummary } from "@/lib/rights-answer";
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

const SUBMIT_TOOL: Anthropic.Tool = {
  name: "submit_rights_report",
  description:
    "Submit the final structured rights checklist. Call this once after you have searched (or immediately for a broad constitutional-rights question). This is the only accepted final answer — do not write an essay.",
  input_schema: {
    type: "object",
    properties: {
      situation: { type: "string" },
      summary: {
        type: "string",
        description:
          "3-5 plain sentences answering the citizen's question. No markdown. Must name the rights, the usual forum, and the first action.",
      },
      domain: {
        type: "string",
        enum: [
          "CIVIL",
          "CRIMINAL",
          "LABOUR",
          "CONSUMER",
          "CONSTITUTIONAL",
          "ENVIRONMENTAL",
          "PROPERTY",
          "FAMILY",
        ],
      },
      statutes: { type: "array", items: { type: "string" } },
      rights: {
        type: "array",
        items: {
          type: "object",
          properties: {
            title: { type: "string" },
            explanation: { type: "string" },
            basis: { type: "string" },
          },
          required: ["title", "explanation", "basis"],
        },
      },
      steps: {
        type: "array",
        items: {
          type: "object",
          properties: {
            order: { type: "number" },
            title: { type: "string" },
            description: { type: "string" },
            authority: { type: "string" },
            timeframe: { type: "string" },
            citations: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  tid: { type: "number" },
                },
                required: ["tid"],
              },
            },
          },
          required: ["title", "description", "authority", "timeframe"],
        },
      },
      evidence: {
        type: "array",
        items: {
          type: "object",
          properties: {
            title: { type: "string" },
            why: { type: "string" },
            typicallyHeldBy: { type: "string" },
          },
          required: ["title", "why"],
        },
      },
      remedies: {
        type: "array",
        items: {
          type: "object",
          properties: {
            title: { type: "string" },
            description: { type: "string" },
            quantumHint: { type: "string" },
            basis: { type: "string" },
          },
          required: ["title", "description"],
        },
      },
      draft: {
        type: "object",
        properties: {
          kind: {
            type: "string",
            enum: ["legal_notice", "conciliation_application", "consumer_complaint", "other"],
          },
          title: { type: "string" },
          body: { type: "string" },
        },
        required: ["kind", "title", "body"],
      },
    },
    required: ["situation", "summary", "domain", "statutes", "rights", "steps"],
  },
};

const RIGHTS_TOOLS: Anthropic.Tool[] = [SEARCH_TOOL, SUBMIT_TOOL];

function reportFromMessage(message: Anthropic.Message): Partial<RightsResponse> | null {
  for (const block of message.content) {
    if (block.type === "tool_use" && block.name === "submit_rights_report") {
      return (block.input ?? {}) as Partial<RightsResponse>;
    }
  }
  return tryExtractJson<Partial<RightsResponse>>(textOf(message));
}

function isUsableReport(raw: Partial<RightsResponse> | null): raw is Partial<RightsResponse> {
  if (!raw || typeof raw !== "object") return false;
  const rights = Array.isArray(raw.rights) ? raw.rights : [];
  const steps = Array.isArray(raw.steps) ? raw.steps : [];
  return rights.length > 0 || steps.length > 0;
}

function isBroadCitizenshipQuestion(problem: string): boolean {
  const text = problem.toLowerCase();
  const asksRights = /\bright(s)?\b/.test(text) || /\bfundamental\b/.test(text);
  const civic =
    /\b(indian|india)\b/.test(text) &&
    /\b(citizen|citizenship|constitution|constitutional)\b/.test(text);
  return asksRights && civic;
}

function constitutionalCitizenFallback(problem: string): Partial<RightsResponse> {
  return {
    situation:
      problem.trim().length > 0
        ? `Broad civic-rights question: ${problem.trim().slice(0, 180)}`
        : "Broad question about the rights of an Indian citizen.",
    summary:
      "As an Indian citizen you hold enforceable fundamental rights against the State — equality before law, the six freedoms in Article 19, life and personal liberty under Article 21, and the right to move the Supreme Court under Article 32 (and the High Court under Article 226). You can also seek records from public authorities under the Right to Information Act, 2005. These rights are enforced in a specific fact pattern, so the usual next step is to write down who did what, where, and when, then use the ordinary forum for that dispute unless only a writ will do.",
    domain: "CONSTITUTIONAL",
    statutes: [
      "Constitution of India",
      "Right to Information Act, 2005",
      "Protection of Human Rights Act, 1993",
    ],
    rights: [
      {
        title: "Equality before law (Article 14)",
        explanation:
          "The State must treat you equally before the law and give equal protection of the laws. Arbitrary State action — including discriminatory rules, selective enforcement, or denial of a benefit given to similarly placed people — can be challenged.",
        basis: "Article 14, Constitution of India",
      },
      {
        title: "Freedoms of speech, assembly, association, movement and profession (Article 19)",
        explanation:
          "Citizens have the six freedoms in Article 19(1). They can be restricted only by a law that fits the grounds in Article 19(2)–(6), not by informal orders or private diktat dressed up as State power.",
        basis: "Article 19, Constitution of India",
      },
      {
        title: "Right to life and personal liberty (Article 21)",
        explanation:
          "No person can be deprived of life or personal liberty except according to a fair, just and reasonable procedure established by law. This is the hook for dignity, livelihood, shelter, health and due process claims against the State.",
        basis: "Article 21, Constitution of India",
      },
      {
        title: "Right to move the Supreme Court (Article 32) and the High Court (Article 226)",
        explanation:
          "If a fundamental right is infringed by the State, you may petition the Supreme Court under Article 32, or the High Court under Article 226 (which also covers other legal rights). These are enforcement remedies, not a substitute for naming the specific dispute.",
        basis: "Articles 32 and 226, Constitution of India",
      },
      {
        title: "Right to information from public authorities",
        explanation:
          "You can seek recorded information from a public authority under the RTI Act, 2005, subject to the exemptions in that Act, and appeal a refusal to the designated Information Commission.",
        basis: "Right to Information Act, 2005",
      },
    ],
    steps: [
      {
        order: 1,
        title: "Turn the question into a concrete fact pattern",
        description:
          "Fundamental rights are enforced against a specific act or omission. Write down who did what, on which date, in which city/State, and what you want undone or granted. Re-run Rights Checker with those facts for a forum-specific checklist.",
        authority: "You — then the proper forum for that dispute",
        timeframe: "same day",
        citations: [],
      },
      {
        order: 2,
        title: "Collect the primary papers",
        description:
          "Keep copies of identity proof, the order/notice/omission you challenge, prior representations, and any FIR, charge, or administrative file number. RTI can fill gaps in public records.",
        authority: "Public authority concerned / RTI Central or State Information Commission",
        timeframe: "within 1–3 days of gathering what you already hold",
        citations: [],
      },
      {
        order: 3,
        title: "Use the ordinary forum first unless only a writ will do",
        description:
          "Labour, consumer, criminal, tenancy and family disputes have dedicated forums. A High Court writ is for State action, jurisdictional error, or where no equally efficacious remedy exists — not a first stop for every civic complaint.",
        authority: "District forum for the subject-matter, else High Court (Art. 226) / Supreme Court (Art. 32)",
        timeframe: "file when papers are ready — no invented waiting period",
        citations: [],
      },
    ],
    evidence: [
      {
        title: "The order, notice, or omission you challenge",
        why: "A rights claim needs a dated State or private act, not an abstract list of Articles.",
        typicallyHeldBy: "you / the public authority",
      },
      {
        title: "Identity and residence proof",
        why: "Citizenship and territorial jurisdiction are usually the first things a registry or commission checks.",
        typicallyHeldBy: "you",
      },
    ],
    remedies: [
      {
        title: "Declaration and quashing of arbitrary State action",
        description: "A writ or statutory appeal can set aside an illegal order and restore the position you were entitled to.",
        quantumHint: "unknown — do not invent",
        basis: "Articles 32 and 226, Constitution of India",
      },
      {
        title: "Information and reasons from a public authority",
        description: "RTI can compel disclosure of records and a speaking order where the Act applies.",
        quantumHint: "unknown — do not invent",
        basis: "Right to Information Act, 2005",
      },
    ],
    draft: {
      kind: "other",
      title: "Skeleton representation to a public authority",
      basedOnTids: [],
      body: `To\nThe [HEAD OF PUBLIC AUTHORITY]\n[DEPARTMENT / OFFICE]\n[CITY, STATE]\n\nSubject: Representation regarding [SPECIFIC GRIEVANCE] — Articles 14 and 21\n\n1. I am [FULL NAME], residing at [ADDRESS].\n2. On [DATE], [AUTHORITY] [WHAT WAS DONE OR REFUSED].\n3. This affects my [EQUAL TREATMENT / LIBERTY / LIVELIHOOD / INFORMATION] under the Constitution of India.\n4. I request: (a) a speaking order within a reasonable time; (b) [SPECIFIC RELIEF]; (c) copies of the relevant file notings.\n\nThis is a template, not a signed pleading. Confirm forum and limitation before you file.\n\nPlace: [CITY]\nDate: [DATE]\n\n[NAME / SIGNATURE]`,
    },
  };
}

const JSON_NUDGE =
  "STOP searching. Call submit_rights_report now with the JSON fields from the system prompt. No markdown, no prose. If the citizen asked a broad question (e.g. rights of an Indian citizen), still submit: domain CONSTITUTIONAL, rights under Articles 14, 19, 21 and 32, and a short next-step checklist that asks for a concrete fact pattern.";

const SYSTEM_PROMPT = `You are the Civic-Sync Rights Checker for Indian law. A citizen describes an active problem. Your job:

1. Use the search_indian_kanoon tool (2-4 focused queries) to ground your answer in BOTH live statutes/sections (doctypes:laws) AND judgments. Always retrieve the relevant Act/section text before relying on case law.
2. If the question is broad (e.g. "what are my rights as an Indian citizen") still finish by calling submit_rights_report: treat it as CONSTITUTIONAL civic rights (Articles 14, 19, 21, 32, RTI Act 2005) rather than refusing or writing an essay.
3. Your FINAL answer MUST be a submit_rights_report tool call (preferred) or ONLY this JSON object (no prose, no markdown fences):
{
  "situation": "one plain-language sentence restating the citizen's problem",
  "summary": "3-5 plain sentences that ANSWER the question: which rights apply, against whom, usual forum, and the first thing to do. No markdown, no bullet markers.",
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
    "body": "a one-page skeleton notice or application as PLAIN TEXT. Numbered paragraphs. Placeholders in [SQUARE BRACKETS]. Cite only docked Acts. NEVER use Markdown (**bold**, # headings, --- rules, or - bullets)."
  }
}

HARD RULES:
- SUMMARY FIRST: "summary" is the citizen-facing answer. Write it as flowing prose a layperson can read without opening any other card.
- RIGHTS FIRST: Populate "rights" with 3-6 concrete entitlements the citizen already has under Indian law for this situation. This is the core of a rights checker — do not skip it or bury it inside steps.
- DRAFT FORMAT: draft.body is a letter, not an essay and not Markdown.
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
      tools: RIGHTS_TOOLS,
      messages,
    });

    let raw = reportFromMessage(response);

    // Agentic tool loop — harvest searches even if a report arrived in the same turn.
    for (let hop = 0; hop < 6 && response.stop_reason === "tool_use"; hop++) {
      const toolUses = response.content.filter(
        (block): block is Anthropic.ToolUseBlock => block.type === "tool_use"
      );

      const toolResults: Anthropic.ToolResultBlockParam[] = [];
      for (const toolUse of toolUses) {
        if (toolUse.name === "submit_rights_report") {
          raw = (toolUse.input ?? {}) as Partial<RightsResponse>;
          toolResults.push({
            type: "tool_result",
            tool_use_id: toolUse.id,
            content: "accepted",
          });
          continue;
        }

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

      if (isUsableReport(raw)) break;

      messages.push({ role: "assistant", content: response.content });
      messages.push({ role: "user", content: toolResults });

      const forceSubmit = hop >= 2 || verifiedDocs.size > 0;
      response = await createMessage({
        max_tokens: 4096,
        system: SYSTEM_PROMPT,
        tools: RIGHTS_TOOLS,
        tool_choice: forceSubmit
          ? { type: "tool", name: "submit_rights_report" }
          : { type: "auto" },
        messages,
      });
      raw = reportFromMessage(response);
    }

    if (!isUsableReport(raw)) {
      // Fresh turn — do not continue a tool_use thread without tool_results.
      response = await createMessage({
        max_tokens: 4096,
        system: SYSTEM_PROMPT,
        tools: [SUBMIT_TOOL],
        tool_choice: { type: "tool", name: "submit_rights_report" },
        messages: [
          {
            role: "user",
            content: `${problem.slice(0, 4000)}\n\n${JSON_NUDGE}`,
          },
        ],
      });
      raw = reportFromMessage(response);
    }

    if (!isUsableReport(raw) && isBroadCitizenshipQuestion(problem)) {
      raw = constitutionalCitizenFallback(problem);
    }

    if (!isUsableReport(raw)) {
      return NextResponse.json(
        {
          error:
            "Could not build a structured rights checklist. Try a concrete situation (place, who, what happened) rather than a general question.",
        },
        { status: 502 }
      );
    }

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

    const situation = String(raw.situation ?? problem.slice(0, 180));
    const payload: RightsResponse = {
      situation,
      summary: composeRightsSummary({
        summary: typeof raw.summary === "string" ? raw.summary : "",
        situation,
        rights,
        steps,
        forum: classified.forum,
      }),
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
