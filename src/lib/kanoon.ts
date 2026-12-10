/**
 * CivicSync V4 — Indian Kanoon API wrapper (SERVER ONLY).
 *
 * Issues structured boolean queries to api.indiankanoon.org and normalizes
 * BOTH judgments and statute/section documents into the legal grounding dock.
 *
 * Zero-hallucination contract: if the API is unreachable or unconfigured we
 * return `grounded: false` with an empty result set. We NEVER fabricate,
 * infer, or mock legal records.
 */
import type {
  Classification,
  KanoonDocKind,
  KanoonJudgment,
  KanoonSearchResult,
} from "@/lib/types";
import { stripHtml } from "@/lib/utils";
import { kanoonDocUrl } from "@/lib/citations";
import { rankDock } from "@/lib/authority";

if (typeof window !== "undefined") {
  throw new Error("SECURITY VIOLATION: src/lib/kanoon.ts was imported into a client bundle.");
}

export { kanoonDocUrl };

const KANOON_API_BASE = "https://api.indiankanoon.org";

interface RawKanoonDoc {
  tid: number;
  title?: string;
  headline?: string;
  docsource?: string;
  publishdate?: string;
}

interface RawKanoonResponse {
  docs?: RawKanoonDoc[];
  found?: string;
  errmsg?: string;
}

function cleanAct(act: string): string {
  return act.replace(/"/g, "").trim();
}

function cleanSection(section: string): string {
  return section.replace(/"/g, "").trim();
}

/**
 * Compose a judgment-oriented boolean query from classification.
 * Includes Acts AND sections — not keywords alone — so retrieval is statute-aware.
 * Prefer the fact-state so Pune labour disputes do not retrieve Delhi clusters first.
 */
export function buildBooleanQuery(classification: Classification): string {
  const actTerms = classification.coreActs
    .slice(0, 3)
    .map((act) => `"${cleanAct(act)}"`);
  const sectionTerms = (classification.provisions?.length
    ? classification.provisions.map((p) => p.provision)
    : classification.sections
  )
    .slice(0, 4)
    .map((section) => `"${cleanSection(section)}"`);
  const keywordTerms = classification.keywords.slice(0, 3);

  const legalClause = [...actTerms, ...sectionTerms].filter(Boolean);
  const keywordClause =
    keywordTerms.length > 1
      ? `(${keywordTerms.join(" ORR ")})`
      : keywordTerms[0] ?? "";

  if (legalClause.length && keywordClause) {
    return `(${legalClause.join(" ORR ")}) ANDD ${keywordClause}`;
  }
  if (legalClause.length) return legalClause.join(" ORR ");
  return keywordClause || classification.summary;
}

/** Queries that target Indian Kanoon's laws corpus (Acts & sections). */
export function buildStatuteQueries(classification: Classification): string[] {
  const queries: string[] = [];
  const acts = classification.coreActs.slice(0, 3).map(cleanAct);

  for (const act of acts) {
    queries.push(`"${act}" doctypes:laws`);
  }

  const bindings =
    classification.provisions?.length > 0
      ? classification.provisions
      : classification.sections.map((section) => ({
          provision: section,
          act: acts[0] ?? "",
        }));

  for (const binding of bindings.slice(0, 5)) {
    const section = cleanSection(binding.provision);
    const act = cleanAct(binding.act || acts[0] || "");
    if (section && act) {
      queries.push(`"${section}" ANDD "${act}" doctypes:laws`);
    } else if (section) {
      queries.push(`"${section}" doctypes:laws`);
    }
  }

  return [...new Set(queries)].slice(0, 6);
}

function normalizeDocs(
  docs: RawKanoonDoc[],
  kind: KanoonDocKind,
  maxResults: number
): KanoonJudgment[] {
  return docs
    .filter((doc) => typeof doc.tid === "number")
    .slice(0, maxResults)
    .map((doc) => ({
      tid: doc.tid,
      title: stripHtml(doc.title ?? `Kanoon Document ${doc.tid}`),
      court: stripHtml(doc.docsource ?? (kind === "statute" ? "Statute / Act" : "Unknown Court")),
      date: doc.publishdate ?? "",
      snippet: stripHtml(doc.headline ?? ""),
      url: kanoonDocUrl(doc.tid),
      kind,
    }));
}

/**
 * Search Indian Kanoon. Returns normalized documents with absolute doc URLs.
 */
export async function searchKanoon(
  formInput: string,
  pagenum = 0,
  maxResults = 8,
  kind: KanoonDocKind = "judgment"
): Promise<KanoonSearchResult> {
  const token = process.env.KANOON_API_TOKEN;
  if (!token) {
    return {
      query: formInput,
      grounded: false,
      results: [],
      judgments: [],
      statutes: [],
      error:
        "KANOON_API_TOKEN is not configured — live legal grounding unavailable. No mock records will be substituted.",
    };
  }

  try {
    const url = `${KANOON_API_BASE}/search/?formInput=${encodeURIComponent(
      formInput
    )}&pagenum=${pagenum}`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Token ${token}`,
        Accept: "application/json",
      },
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        query: formInput,
        grounded: false,
        results: [],
        judgments: [],
        statutes: [],
        error: `Indian Kanoon API returned HTTP ${response.status}.`,
      };
    }

    const payload = (await response.json()) as RawKanoonResponse;
    if (payload.errmsg) {
      return {
        query: formInput,
        grounded: false,
        results: [],
        judgments: [],
        statutes: [],
        error: payload.errmsg,
      };
    }

    const results = normalizeDocs(payload.docs ?? [], kind, maxResults);
    const judgments = kind === "judgment" ? results : [];
    const statutes = kind === "statute" ? results : [];

    return {
      query: formInput,
      grounded: results.length > 0,
      results,
      judgments,
      statutes,
    };
  } catch (error) {
    return {
      query: formInput,
      grounded: false,
      results: [],
      judgments: [],
      statutes: [],
      error: `Indian Kanoon request failed: ${error instanceof Error ? error.message : "network error"}`,
    };
  }
}

function mergeByTid(docs: KanoonJudgment[]): KanoonJudgment[] {
  const map = new Map<number, KanoonJudgment>();
  for (const doc of docs) {
    const existing = map.get(doc.tid);
    if (!existing) {
      map.set(doc.tid, doc);
      continue;
    }
    // Prefer explicit statute tagging when the same tid appears twice.
    if (doc.kind === "statute" && existing.kind !== "statute") {
      map.set(doc.tid, doc);
    }
  }
  return [...map.values()];
}

/**
 * Fetch live statute / section documents for classified Acts & sections.
 */
export async function fetchStatuteDock(
  classification: Classification,
  maxPerQuery = 3
): Promise<{ statutes: KanoonJudgment[]; queries: string[]; error?: string }> {
  const queries = buildStatuteQueries(classification);
  if (queries.length === 0) {
    return { statutes: [], queries: [] };
  }

  const settled = await Promise.all(
    queries.map((query) => searchKanoon(query, 0, maxPerQuery, "statute"))
  );

  const statutes = mergeByTid(settled.flatMap((r) => r.statutes));
  const error = settled.find((r) => r.error)?.error;

  return { statutes, queries, error };
}

/**
 * Full legal grounding: statute/section docs + judgment precedents.
 * Classification → Acts/sections (laws corpus) + case law in parallel.
 */
export async function fetchPrecedentDock(
  classification: Classification,
  maxJudgments = 8
): Promise<KanoonSearchResult> {
  const judgmentQuery = buildBooleanQuery(classification);

  const [judgmentPrimary, statutePack] = await Promise.all([
    searchKanoon(judgmentQuery, 0, maxJudgments, "judgment"),
    fetchStatuteDock(classification, 3),
  ]);

  let judgments = judgmentPrimary.judgments;
  let judgmentQueryUsed = judgmentQuery;

  if (!judgmentPrimary.grounded && !judgmentPrimary.error) {
    const fallbackQuery = [
      ...classification.coreActs.slice(0, 1),
      ...classification.sections.slice(0, 2),
      ...classification.keywords.slice(0, 3),
    ]
      .filter(Boolean)
      .join(" ");
    const fallback = await searchKanoon(fallbackQuery, 0, maxJudgments, "judgment");
    judgments = fallback.judgments;
    judgmentQueryUsed = fallbackQuery;
  }

  const ranked = rankDock(mergeByTid([...statutePack.statutes, ...judgments]), classification.factsState);
  const statutes = ranked.filter((d) => d.kind === "statute");
  const rankedJudgments = ranked.filter((d) => d.kind !== "statute");
  const queries = [
    ...statutePack.queries.map((q) => `statute: ${q}`),
    `judgment: ${judgmentQueryUsed}`,
    classification.factsState ? `state: ${classification.factsState}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return {
    query: queries,
    grounded: ranked.length > 0,
    results: ranked,
    judgments: rankedJudgments,
    statutes,
    error: judgmentPrimary.error ?? statutePack.error,
  };
}
