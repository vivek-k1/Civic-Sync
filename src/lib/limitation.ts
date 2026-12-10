/**
 * Civic-Sync — Limitation / maintainability defaults.
 *
 * If the special statute does not clearly fix a clock, we emit unknown.
 * Inventing "30–45 days to file" is a product defect, not helpful colour.
 */
import type { CanonicalizedAct } from "@/lib/statute-registry";
import type { LegalDomain, LimitationCard } from "@/lib/types";

interface LimitationRule {
  actId: string;
  period: string;
  startsFrom: string;
  condonable: boolean | null;
  statuteBasis: string;
}

const RULES: LimitationRule[] = [
  {
    actId: "cpa_2019",
    period: "2 years from the date of cause of action",
    startsFrom: "The date on which the deficiency / unfair trade practice arose (CPA 2019 s. 69).",
    condonable: true,
    statuteBasis: "Consumer Protection Act, 2019, s. 69",
  },
  {
    actId: "gratuity_1972",
    period:
      "Apply to the employer as soon as gratuity becomes payable; then the Controlling Authority if unpaid",
    startsFrom: "The date gratuity became payable on termination / resignation / retirement (s. 4 / s. 7).",
    condonable: true,
    statuteBasis: "Payment of Gratuity Act, 1972, ss. 4 and 7",
  },
  {
    actId: "ngt_2010",
    period: "6 months from the date on which the cause of action first arose (with a limited condonation window)",
    startsFrom: "First accrual of the environmental cause of action.",
    condonable: true,
    statuteBasis: "National Green Tribunal Act, 2010, s. 14",
  },
  {
    actId: "rti_2005",
    period: "No limitation to file an RTI request; first appeal typically within 30 days of the CPIO reply / deemed refusal",
    startsFrom: "Date of CPIO response or the date a response was due.",
    condonable: true,
    statuteBasis: "Right to Information Act, 2005, s. 19",
  },
];

const DOMAIN_FALLBACK: Partial<Record<LegalDomain, LimitationCard>> = {
  LABOUR: {
    period: "unknown — do not invent a number",
    startsFrom: "Date of termination / last refusal of dues, for most industrial disputes.",
    condonable: null,
    statuteBasis: "",
    unknown: true,
    warning:
      "The Industrial Disputes Act, 1947 has no CPC-style limitation bar, but long delay can defeat a reference. Do not invent a filing deadline.",
  },
  CONSTITUTIONAL: {
    period: "unknown — laches, not a fixed clock",
    startsFrom: "When the impugned action became known.",
    condonable: null,
    statuteBasis: "Articles 32 / 226 — unexplained delay can still kill a writ.",
    unknown: true,
    warning: "Writs are not governed by the Limitation Act the way suits are. Unexplained delay is still fatal.",
  },
  CIVIL: {
    period: "often 3 years for money / contract claims — confirm the Limitation Act article before filing",
    startsFrom: "When the right to sue accrued.",
    condonable: true,
    statuteBasis: "Limitation Act, 1963 (article depends on the cause of action)",
    unknown: false,
    warning: "Confirm the specific article. Do not treat 3 years as universal.",
  },
  CRIMINAL: {
    period: "unknown — BNSS / CrPC limitation depends on the offence's maximum punishment",
    startsFrom: "Date of the offence, subject to continuing-offence rules.",
    condonable: null,
    statuteBasis: "BNSS / CrPC chapter on limitation for taking cognizance",
    unknown: true,
  },
  FAMILY: {
    period: "unknown — personal law and PWDVA clocks differ; do not invent a number",
    startsFrom: "Depends on the relief (divorce, maintenance, protection order).",
    condonable: null,
    statuteBasis: "",
    unknown: true,
  },
  PROPERTY: {
    period: "unknown — possession, rent, and title claims use different Limitation Act articles",
    startsFrom: "When the right to sue accrued or possession was lost.",
    condonable: null,
    statuteBasis: "Limitation Act, 1963",
    unknown: true,
  },
  ENVIRONMENTAL: {
    period: "NGT applications often 6 months from first cause of action — confirm s. 14 before filing",
    startsFrom: "First accrual of the environmental cause of action.",
    condonable: true,
    statuteBasis: "National Green Tribunal Act, 2010, s. 14 (if NGT is the forum)",
    unknown: false,
  },
  CONSUMER: {
    period: "2 years from the date of cause of action",
    startsFrom: "Date of deficiency / unfair trade practice.",
    condonable: true,
    statuteBasis: "Consumer Protection Act, 2019, s. 69",
    unknown: false,
  },
};

export function buildLimitationCard(input: {
  domain: LegalDomain;
  acts: CanonicalizedAct[];
  model?: Partial<LimitationCard> | null;
}): LimitationCard {
  const matchedRule = RULES.find((rule) => input.acts.some((act) => act.id === rule.actId));
  if (matchedRule) {
    return {
      period: matchedRule.period,
      startsFrom: matchedRule.startsFrom,
      condonable: matchedRule.condonable,
      statuteBasis: matchedRule.statuteBasis,
      unknown: false,
    };
  }

  const modelPeriod = input.model?.period?.trim() ?? "";
  const modelLooksInvented =
    /^\d[\d\s–-]*days$/i.test(modelPeriod) ||
    /30-45|within 30|file within \d+/i.test(modelPeriod);

  if (input.model && modelPeriod && !modelLooksInvented && !input.model.unknown) {
    return {
      period: modelPeriod,
      startsFrom: input.model.startsFrom?.trim() || "When the right to sue accrued.",
      condonable: input.model.condonable ?? null,
      statuteBasis: input.model.statuteBasis?.trim() || "",
      unknown: false,
      warning: input.model.warning,
    };
  }

  return (
    DOMAIN_FALLBACK[input.domain] ?? {
      period: "unknown — do not invent a number",
      startsFrom: "When the right to sue accrued.",
      condonable: null,
      statuteBasis: "",
      unknown: true,
    }
  );
}
