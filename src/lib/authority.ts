/**
 * Civic-Sync — Authority ranking and dock hygiene (client-safe).
 *
 * A verified tid is not controlling law. Rank: Union statute of the classified
 * Act → Supreme Court → High Court of the fact-state → other High Courts →
 * tribunals → district courts. Drop off-state labour statutes and near-duplicate
 * district clusters.
 */
import type { AuthorityTier, KanoonJudgment } from "@/lib/types";
import { stateByName } from "@/lib/states";

const TIER_WEIGHT: Record<AuthorityTier, number> = {
  union_statute: 100,
  sc: 90,
  home_hc: 75,
  other_hc: 55,
  tribunal: 45,
  district: 20,
  other: 10,
};

export function classifyAuthority(
  doc: KanoonJudgment,
  factsState?: string | null
): AuthorityTier {
  if (doc.kind === "statute") {
    const src = `${doc.court} ${doc.title}`.toLowerCase();
    if (/state of|rajasthan|uttar pradesh|west bengal|kerala|karnataka|tamil|gujarat|punjab|haryana|bihar|madhya/.test(src)) {
      const home = stateByName(factsState);
      if (home && src.includes(home.name.toLowerCase())) return "union_statute";
      return "other";
    }
    return "union_statute";
  }

  const court = (doc.court || "").toLowerCase();
  const title = (doc.title || "").toLowerCase();
  const blob = `${court} ${title}`;

  if (/supreme court|sc of india|\bsc\b.*india/.test(blob)) return "sc";
  if (/high court|\bhc\b/.test(blob)) {
    const home = stateByName(factsState);
    if (home && (blob.includes(home.name.toLowerCase()) || blob.includes(home.highCourt.toLowerCase()))) {
      return "home_hc";
    }
    if (home) {
      const aliasesHit = home.aliases.some((alias) => blob.includes(alias));
      if (aliasesHit) return "home_hc";
    }
    return "other_hc";
  }
  if (
    /tribunal|labour court|industrial tribunal|ngt|nclt|consumer|cat |armed forces/.test(blob)
  ) {
    return "tribunal";
  }
  if (/district|sessions|metropolitan|mmc |magistrate|civil judge|family court/.test(blob)) {
    return "district";
  }
  return "other";
}

function normalizePartyTitle(title: string): string {
  const lower = title.toLowerCase();
  const afterVs = lower.split(/\bvs\.?\b|\sv\s/)[1] ?? lower;
  return afterVs
    .replace(/\bon\s+\d{1,2}\s+\w+\s+\d{4}\b/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\b(and|anr|ors|ltd|pvt|private|limited|m|s)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

function isOffStateLabourStatute(doc: KanoonJudgment, factsState?: string | null): boolean {
  if (doc.kind !== "statute") return false;
  const home = stateByName(factsState);
  if (!home) return false;
  const blob = `${doc.title} ${doc.court}`.toLowerCase();
  if (!/industrial disputes|shops and establishment|labour/.test(blob)) return false;
  const mentionsAnotherState = [
    "rajasthan",
    "uttar pradesh",
    "u.p.",
    "west bengal",
    "kerala",
    "tamil nadu",
    "karnataka",
    "gujarat",
    "punjab",
    "haryana",
    "bihar",
    "delhi",
  ].some((name) => blob.includes(name) && !home.name.toLowerCase().includes(name) && name !== home.id);
  if (!mentionsAnotherState) return false;
  return !blob.includes(home.name.toLowerCase());
}

/**
 * Rank, tag, drop off-state labour statutes, and collapse duplicate district clusters.
 */
export function rankDock(
  docs: KanoonJudgment[],
  factsState?: string | null
): KanoonJudgment[] {
  const tagged = docs
    .filter((doc) => !isOffStateLabourStatute(doc, factsState))
    .map((doc) => {
      const tier = classifyAuthority(doc, factsState);
      return {
        ...doc,
        tier,
        rankScore: TIER_WEIGHT[tier],
        stateMatch: tier === "home_hc" || (doc.kind === "statute" && tier === "union_statute"),
      };
    });

  tagged.sort((a, b) => {
    if (b.rankScore !== a.rankScore) return b.rankScore - a.rankScore;
    if ((a.kind === "statute" ? 1 : 0) !== (b.kind === "statute" ? 1 : 0)) {
      return a.kind === "statute" ? -1 : 1;
    }
    return 0;
  });

  const seenParties = new Map<string, number>();
  const out: KanoonJudgment[] = [];
  for (const doc of tagged) {
    if (doc.tier === "district") {
      const key = normalizePartyTitle(doc.title);
      const count = seenParties.get(key) ?? 0;
      if (count >= 1) continue;
      seenParties.set(key, count + 1);
    }
    out.push(doc);
  }

  const statutes = out.filter((d) => d.kind === "statute").slice(0, 12);
  const judgments = out.filter((d) => d.kind !== "statute").slice(0, 8);
  return [...statutes, ...judgments];
}

export function tierLabel(tier?: AuthorityTier): string {
  switch (tier) {
    case "union_statute":
      return "Union statute";
    case "sc":
      return "Supreme Court";
    case "home_hc":
      return "Home High Court";
    case "other_hc":
      return "Other High Court";
    case "tribunal":
      return "Tribunal";
    case "district":
      return "District court";
    default:
      return "Unranked";
  }
}
