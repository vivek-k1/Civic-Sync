/**
 * Civic-Sync gold set — deterministic checks of the legal operating layer.
 * Run with: npm run eval
 */
import { finalizeClassification } from "@/lib/legal-ops";
import { canonicalizeActs, resolveStatute } from "@/lib/statute-registry";
import { courtroomPairFor } from "@/lib/forum";
import { rankDock } from "@/lib/authority";
import { findDockMatch } from "@/lib/citations";
import { inferFactsState } from "@/lib/states";
import type { KanoonJudgment } from "@/lib/types";

export interface GoldCase {
  id: string;
  narrative: string;
  expectDomain: string;
  expectActIncludes: string;
  expectForumKind: string;
  expectSideA: string;
  expectState?: string;
}

export const GOLD_CASES: GoldCase[] = [
  {
    id: "pune-retrenchment",
    narrative:
      "A factory worker in Pune was terminated after 8 years without notice or gratuity after complaining about unpaid overtime. He wants reinstatement.",
    expectDomain: "LABOUR",
    expectActIncludes: "Industrial Disputes Act, 1947",
    expectForumKind: "labour_court",
    expectSideA: "workman",
    expectState: "Maharashtra",
  },
  {
    id: "deposit-pune",
    narrative:
      "My landlord in Pune is refusing to return my security deposit two months after I vacated the flat despite a clean handover.",
    expectDomain: "CONSUMER",
    expectActIncludes: "Consumer Protection Act, 2019",
    expectForumKind: "consumer_commission",
    expectSideA: "complainant",
    expectState: "Maharashtra",
  },
  {
    id: "fir-delhi",
    narrative:
      "Police in Delhi registered an FIR against me in August 2025 for cheating under the new criminal codes after a business dispute.",
    expectDomain: "CRIMINAL",
    expectActIncludes: "Bharatiya Nyaya Sanhita, 2023",
    expectForumKind: "magistrate",
    expectSideA: "prosecution",
    expectState: "Delhi",
  },
  {
    id: "writ-article21",
    narrative:
      "The municipal corporation in Bengaluru demolished my pavement stall without notice. I want a High Court writ for violation of Article 21.",
    expectDomain: "CONSTITUTIONAL",
    expectActIncludes: "Constitution of India",
    expectForumKind: "high_court_writ",
    expectSideA: "petitioner",
    expectState: "Karnataka",
  },
];

export function evalCanonicalStatutes(): string[] {
  const failures: string[] = [];
  const ir = resolveStatute("Code of Industrial Relations, 2020");
  if (!ir || ir.shortTitle !== "Industrial Relations Code, 2020" || ir.inForce) {
    failures.push("IR Code alias must resolve and be flagged not in force");
  }
  const acts = canonicalizeActs(["Code of Industrial Relations, 2020", "Industrial Disputes Act, 1947"]);
  const ida = acts.find((a) => a.id === "ida_1947");
  const code = acts.find((a) => a.id === "ir_code_2020");
  if (!ida?.inForce) failures.push("IDA 1947 must be in force");
  if (code?.inForce) failures.push("IR Code must not be in force");
  return failures;
}

export function evalForumPairs(): string[] {
  const failures: string[] = [];
  if (courtroomPairFor("LABOUR").sideA.id !== "workman") {
    failures.push("LABOUR sideA must be workman, not prosecution");
  }
  if (courtroomPairFor("CRIMINAL").sideA.id !== "prosecution") {
    failures.push("CRIMINAL sideA must be prosecution");
  }
  if (courtroomPairFor("CONSUMER").sideA.id !== "complainant") {
    failures.push("CONSUMER sideA must be complainant");
  }
  return failures;
}

export function evalFinalizeGold(): string[] {
  const failures: string[] = [];
  for (const gold of GOLD_CASES) {
    const result = finalizeClassification(
      {
        domain: gold.expectDomain as never,
        coreActs:
          gold.id === "pune-retrenchment"
            ? ["Code of Industrial Relations, 2020", "Industrial Disputes Act, 1947", "Payment of Gratuity Act, 1972"]
            : [gold.expectActIncludes],
        sections: gold.id === "pune-retrenchment" ? ["Section 25F", "Section 4"] : [],
        keywords: ["test"],
        summary: gold.narrative,
        confidence: 0.9,
      },
      gold.narrative
    );
    if (result.domain !== gold.expectDomain) {
      failures.push(`${gold.id}: domain ${result.domain}`);
    }
    if (!result.coreActs.some((a) => a.includes(gold.expectActIncludes.split(",")[0]))) {
      failures.push(`${gold.id}: missing act ${gold.expectActIncludes}, got ${result.coreActs.join(", ")}`);
    }
    if (gold.id === "pune-retrenchment" && result.coreActs.some((a) => /Industrial Relations Code/.test(a))) {
      failures.push(`${gold.id}: IR Code leaked into in-force coreActs`);
    }
    if (result.forum.kind !== gold.expectForumKind) {
      failures.push(`${gold.id}: forum ${result.forum.kind}`);
    }
    if (courtroomPairFor(result.domain).sideA.id !== gold.expectSideA) {
      failures.push(`${gold.id}: sideA ${courtroomPairFor(result.domain).sideA.id}`);
    }
    if (gold.expectState && inferFactsState(gold.narrative) !== gold.expectState) {
      failures.push(`${gold.id}: state ${inferFactsState(gold.narrative)}`);
    }
    if (gold.id === "pune-retrenchment") {
      const gratuityBind = result.provisions.find((p) => p.provision === "Section 4");
      if (gratuityBind && !/Gratuity/.test(gratuityBind.act)) {
        failures.push(`${gold.id}: Section 4 bound to ${gratuityBind.act} instead of Gratuity Act`);
      }
    }
  }
  return failures;
}

export function evalRankAndCitations(): string[] {
  const failures: string[] = [];
  const docs: KanoonJudgment[] = [
    {
      tid: 1,
      title: "Section 25F in The Industrial Disputes Act, 1947",
      court: "Union of India - Section",
      date: "1947-03-11",
      snippet: "",
      url: "https://indiankanoon.org/doc/1/",
      kind: "statute",
    },
    {
      tid: 2,
      title: "The Rajasthan Industrial Disputes Rules, 1958",
      court: "State of Rajasthan - Act",
      date: "1958-06-04",
      snippet: "",
      url: "https://indiankanoon.org/doc/2/",
      kind: "statute",
    },
    {
      tid: 3,
      title: "Pappu Singh vs M/S Blue Heaven Cosmetics Pvt Ltd on 21 September, 2024",
      court: "Delhi District Court",
      date: "2024-09-21",
      snippet: "",
      url: "https://indiankanoon.org/doc/3/",
      kind: "judgment",
    },
    {
      tid: 4,
      title: "Ramraj vs M/S Blue Heaven Cosmetics Pvt. Ltd on 21 September, 2024",
      court: "Delhi District Court",
      date: "2024-09-21",
      snippet: "",
      url: "https://indiankanoon.org/doc/4/",
      kind: "judgment",
    },
    {
      tid: 5,
      title: "Workmen of Firestone Tyre vs Management",
      court: "Supreme Court of India",
      date: "1973-01-01",
      snippet: "",
      url: "https://indiankanoon.org/doc/5/",
      kind: "judgment",
    },
  ];

  const ranked = rankDock(docs, "Maharashtra");
  if (ranked.some((d) => d.tid === 2)) {
    failures.push("Rajasthan ID rules must be dropped for a Maharashtra fact-state");
  }
  const districtHits = ranked.filter((d) => d.tier === "district");
  if (districtHits.length > 1) {
    failures.push("duplicate Blue Heaven district cluster was not collapsed");
  }
  const sc = ranked.find((d) => d.tid === 5);
  const district = ranked.find((d) => d.tier === "district");
  if (sc && district && (sc.rankScore ?? 0) <= (district.rankScore ?? 0)) {
    failures.push("Supreme Court must outrank district court");
  }

  const wrong = findDockMatch("Section 4 Payment of Gratuity", [
    {
      tid: 99,
      title: "Section 4 in The Industrial Disputes Act, 1947",
      court: "Union of India",
      date: "",
      snippet: "",
      url: "",
      kind: "statute",
    },
  ]);
  if (wrong) {
    failures.push("fuzzy matcher must not bind Gratuity s.4 onto IDA s.4");
  }

  return failures;
}

export function runGoldEval(): { passed: number; failed: number; failures: string[] } {
  const failures = [
    ...evalCanonicalStatutes(),
    ...evalForumPairs(),
    ...evalFinalizeGold(),
    ...evalRankAndCitations(),
  ];
  const total = 4 + GOLD_CASES.length * 4;
  return { passed: Math.max(0, total - failures.length), failed: failures.length, failures };
}
