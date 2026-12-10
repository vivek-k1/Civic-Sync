/**
 * Civic-Sync — Legal operating layer post-processor (client-safe).
 *
 * Runs after Haiku classification. Canonicalises Acts, binds sections to the
 * right statute, fills forum + limitation, and never lets an unenforced Code
 * become the primary retrieval target.
 */
import { bindProvisions, canonicalizeActs } from "@/lib/statute-registry";
import { buildForumCard } from "@/lib/forum";
import { buildLimitationCard } from "@/lib/limitation";
import { inferFactsState } from "@/lib/states";
import type {
  Classification,
  ForumCard,
  LegalDomain,
  LimitationCard,
} from "@/lib/types";

const VALID_DOMAINS: LegalDomain[] = [
  "CIVIL",
  "CRIMINAL",
  "LABOUR",
  "CONSUMER",
  "CONSTITUTIONAL",
  "ENVIRONMENTAL",
  "PROPERTY",
  "FAMILY",
];

export function isLegalDomain(value: unknown): value is LegalDomain {
  return typeof value === "string" && VALID_DOMAINS.includes(value as LegalDomain);
}

export { VALID_DOMAINS };

export function finalizeClassification(
  raw: Partial<Classification>,
  narrative: string
): Classification {
  const domain: LegalDomain = isLegalDomain(raw.domain) ? raw.domain : "CIVIL";
  const acts = canonicalizeActs(Array.isArray(raw.coreActs) ? raw.coreActs.map(String) : []);
  const inForceActs = acts.filter((a) => a.recognized && a.inForce);
  const flaggedCodes = acts.filter((a) => a.recognized && !a.inForce);

  const sectionStrings = Array.isArray(raw.sections)
    ? raw.sections.map((s) => (typeof s === "string" ? s : String((s as { provision?: string }).provision ?? "")))
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const provisions = bindProvisions(sectionStrings, inForceActs.length ? inForceActs : acts);
  const factsState = raw.forum?.factsState || inferFactsState(narrative);

  const forum: ForumCard = buildForumCard({
    domain,
    narrative,
    factsState,
    modelForum: raw.forum ?? null,
  });

  const limitation: LimitationCard = buildLimitationCard({
    domain,
    acts,
    model: raw.limitation ?? null,
  });

  return {
    domain,
    coreActs: (inForceActs.length ? inForceActs : acts).map((a) => a.shortTitle).slice(0, 4),
    flaggedCodes: flaggedCodes.map((a) => ({
      title: a.shortTitle,
      note: a.successorNote || "Enacted but not treated as in-force controlling law.",
    })),
    sections: provisions.map((p) => p.provision),
    provisions,
    keywords: Array.isArray(raw.keywords)
      ? raw.keywords.map(String).slice(0, 8)
      : [],
    summary:
      typeof raw.summary === "string" && raw.summary.trim().length > 0
        ? raw.summary.trim()
        : narrative.slice(0, 280),
    confidence:
      typeof raw.confidence === "number" ? Math.min(1, Math.max(0, raw.confidence)) : 0.5,
    forum,
    limitation,
    factsState: forum.factsState,
  };
}
