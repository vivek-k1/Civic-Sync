/**
 * Civic-Sync — Forum, procedure, and courtroom-side pairs (client-safe).
 *
 * Domain is not forum. A Pune factory termination is Labour Court /
 * Industrial Tribunal, not a criminal prosecution.
 */
import type {
  AgentPersona,
  CourtroomPair,
  ForumCard,
  LegalDomain,
} from "@/lib/types";
import { INDIAN_STATES, inferFactsState } from "@/lib/states";

const WORKMAN: AgentPersona = {
  id: "workman",
  label: "Workman's Counsel",
  color: "statute",
  description:
    "Counsel for the workman or union — illegal retrenchment, statutory dues, and reinstatement before the labour forum.",
};

const MANAGEMENT: AgentPersona = {
  id: "management",
  label: "Management's Counsel",
  color: "defence",
  description:
    "Counsel for the employer — maintainability, misconduct, bona fide closure, and quantum.",
};

const PROSECUTION: AgentPersona = {
  id: "prosecution",
  label: "Prosecution",
  color: "prosecution",
  description:
    "State prosecutor pressing the charge under the Bharatiya Nyaya Sanhita / special statute.",
};

const DEFENCE: AgentPersona = {
  id: "defence",
  label: "Defence Counsel",
  color: "defence",
  description:
    "Defence advocate on presumption of innocence, procedure under BNSS, and proof.",
};

const PETITIONER: AgentPersona = {
  id: "petitioner",
  label: "Petitioner's Counsel",
  color: "statute",
  description:
    "Counsel for the aggrieved party establishing breach, entitlement, and relief.",
};

const RESPONDENT: AgentPersona = {
  id: "respondent",
  label: "Respondent's Counsel",
  color: "defence",
  description:
    "Counsel resisting the claim — maintainability, limitation, jurisdiction, and facts.",
};

const COMPLAINANT: AgentPersona = {
  id: "complainant",
  label: "Complainant's Counsel",
  color: "statute",
  description:
    "Counsel for the consumer / complainant before the Consumer Commission.",
};

const OPPOSITE_PARTY: AgentPersona = {
  id: "opposite_party",
  label: "Opposite Party's Counsel",
  color: "defence",
  description:
    "Counsel for the trader, manufacturer, or service provider resisting the consumer complaint.",
};

export function courtroomPairFor(domain: LegalDomain): CourtroomPair {
  switch (domain) {
    case "LABOUR":
      return { sideA: WORKMAN, sideB: MANAGEMENT };
    case "CRIMINAL":
      return { sideA: PROSECUTION, sideB: DEFENCE };
    case "CONSUMER":
      return { sideA: COMPLAINANT, sideB: OPPOSITE_PARTY };
    default:
      return { sideA: PETITIONER, sideB: RESPONDENT };
  }
}

const FORUM_DEFAULTS: Record<
  LegalDomain,
  Omit<ForumCard, "territorialNote" | "factsState">
> = {
  LABOUR: {
    kind: "labour_court",
    primary: "Labour Court / Industrial Tribunal",
    procedure:
      "Raise an industrial dispute; in many states a workman may approach the labour forum directly under s. 2A of the Industrial Disputes Act, 1947 after conciliation fails or is not required.",
    whoFiles: "Workman or a registered trade union",
    confidence: 0.72,
  },
  CRIMINAL: {
    kind: "magistrate",
    primary: "Magistrate / Sessions Court (by offence gravity)",
    procedure:
      "FIR / complaint, investigation, and trial under the Bharatiya Nagarik Suraksha Sanhita, 2023 (or CrPC for pending cases).",
    whoFiles: "State (on FIR) or the complainant (complaint case)",
    confidence: 0.7,
  },
  CONSUMER: {
    kind: "consumer_commission",
    primary: "District Consumer Disputes Redressal Commission",
    procedure:
      "Written complaint with pecuniary and territorial jurisdiction under the Consumer Protection Act, 2019. Appeal lies to the State then National Commission.",
    whoFiles: "Consumer / recognised consumer association",
    confidence: 0.78,
  },
  CONSTITUTIONAL: {
    kind: "high_court_writ",
    primary: "High Court (writ) / Supreme Court (Art. 32)",
    procedure:
      "Writ petition under Article 226 (High Court) or Article 32 (Supreme Court) after ordinary remedies are inadequate.",
    whoFiles: "Aggrieved person / public-interest petitioner",
    confidence: 0.7,
  },
  ENVIRONMENTAL: {
    kind: "ngt",
    primary: "National Green Tribunal, then High Court",
    procedure:
      "Application before the NGT under the National Green Tribunal Act, 2010 where the dispute is a scheduled environmental statute; otherwise writ / civil suit.",
    whoFiles: "Aggrieved person or environmental association",
    confidence: 0.68,
  },
  PROPERTY: {
    kind: "civil_court",
    primary: "Civil Court / Rent Controller (if a rent statute applies)",
    procedure:
      "Civil suit or rent-control application in the court that has territorial and pecuniary jurisdiction over the property.",
    whoFiles: "Owner, tenant, or person in possession, as the case may be",
    confidence: 0.66,
  },
  FAMILY: {
    kind: "family_court",
    primary: "Family Court / Magistrate (Domestic Violence Act)",
    procedure:
      "Petition under the personal law that applies, or an application under the Protection of Women from Domestic Violence Act, 2005 before the Magistrate.",
    whoFiles: "Spouse, child, or aggrieved woman as the statute allows",
    confidence: 0.7,
  },
  CIVIL: {
    kind: "civil_court",
    primary: "Civil Court of territorial and pecuniary jurisdiction",
    procedure:
      "Plaint under the Code of Civil Procedure, 1908. Check limitation and cause of action before filing.",
    whoFiles: "Plaintiff / applicant",
    confidence: 0.65,
  },
};

export function buildForumCard(input: {
  domain: LegalDomain;
  narrative: string;
  factsState?: string | null;
  modelForum?: Partial<ForumCard> | null;
}): ForumCard {
  const inferred = input.factsState || inferFactsState(input.narrative);
  const stateMeta = INDIAN_STATES.find(
    (s) => s.id === inferred || s.name.toLowerCase() === inferred?.toLowerCase()
  );
  const defaults = FORUM_DEFAULTS[input.domain];
  const territorialNote = stateMeta
    ? `Facts point to ${stateMeta.name}. Prefer that State's labour / civil / consumer seat — not another State's statute or a Delhi district cluster.`
    : "Fact-state is unclear. Do not assume Delhi or a High Court far from the cause of action.";

  const primary =
    input.modelForum?.primary && input.modelForum.primary.length > 8
      ? input.modelForum.primary
      : inferred && input.domain === "LABOUR"
        ? `Labour Court / Industrial Tribunal, ${stateMeta?.name ?? inferred}`
        : inferred && input.domain === "CONSUMER"
          ? `District Consumer Commission, ${stateMeta?.name ?? inferred}`
          : defaults.primary;

  return {
    kind: input.modelForum?.kind ?? defaults.kind,
    primary,
    procedure: input.modelForum?.procedure || defaults.procedure,
    whoFiles: input.modelForum?.whoFiles || defaults.whoFiles,
    territorialNote,
    factsState: stateMeta?.name ?? inferred,
    confidence: clamp01(input.modelForum?.confidence ?? defaults.confidence),
  };
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0.5;
  return Math.min(1, Math.max(0, value));
}

export { WORKMAN, MANAGEMENT, PROSECUTION, DEFENCE, PETITIONER, RESPONDENT };
