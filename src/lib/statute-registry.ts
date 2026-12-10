/**
 * Civic-Sync — Canonical Indian statute registry (client-safe).
 *
 * Classifiers emit free-text Act names. This registry is the only source of
 * short titles the rest of the pipeline may treat as retrieval targets.
 * Labour Codes 2019–2020 are listed but flagged as not fully in force.
 */

export interface CanonicalStatute {
  id: string;
  shortTitle: string;
  year: number;
  aliases: string[];
  domains: Array<
    | "CIVIL"
    | "CRIMINAL"
    | "LABOUR"
    | "CONSUMER"
    | "CONSTITUTIONAL"
    | "ENVIRONMENTAL"
    | "PROPERTY"
    | "FAMILY"
  >;
  /** False when the statute is enacted but not a drop-in replacement in force nationwide. */
  inForce: boolean;
  successorNote?: string;
  /** Typical section prefixes that belong to this Act (used to bind "Section 4"). */
  sectionHints?: string[];
}

export const STATUTE_REGISTRY: CanonicalStatute[] = [
  {
    id: "ida_1947",
    shortTitle: "Industrial Disputes Act, 1947",
    year: 1947,
    aliases: ["ida", "industrial disputes act", "industrial dispute act"],
    domains: ["LABOUR"],
    inForce: true,
    sectionHints: ["25f", "25g", "25h", "25n", "25o", "2a", "10", "11a", "17b", "18", "33", "33a"],
  },
  {
    id: "gratuity_1972",
    shortTitle: "Payment of Gratuity Act, 1972",
    year: 1972,
    aliases: ["gratuity act", "payment of gratuity"],
    domains: ["LABOUR"],
    inForce: true,
    sectionHints: ["4", "7", "8"],
  },
  {
    id: "wages_1936",
    shortTitle: "Payment of Wages Act, 1936",
    year: 1936,
    aliases: ["payment of wages act"],
    domains: ["LABOUR"],
    inForce: true,
  },
  {
    id: "min_wages_1948",
    shortTitle: "Minimum Wages Act, 1948",
    year: 1948,
    aliases: ["minimum wages act"],
    domains: ["LABOUR"],
    inForce: true,
  },
  {
    id: "factories_1948",
    shortTitle: "Factories Act, 1948",
    year: 1948,
    aliases: ["factories act"],
    domains: ["LABOUR"],
    inForce: true,
  },
  {
    id: "standing_orders_1946",
    shortTitle: "Industrial Employment (Standing Orders) Act, 1946",
    year: 1946,
    aliases: ["standing orders act", "industrial employment standing orders"],
    domains: ["LABOUR"],
    inForce: true,
  },
  {
    id: "mh_shops_2017",
    shortTitle:
      "Maharashtra Shops and Establishments (Regulation of Employment and Conditions of Service) Act, 2017",
    year: 2017,
    aliases: ["maharashtra shops", "shops and establishments act maharashtra"],
    domains: ["LABOUR"],
    inForce: true,
  },
  {
    id: "ir_code_2020",
    shortTitle: "Industrial Relations Code, 2020",
    year: 2020,
    aliases: [
      "code of industrial relations",
      "industrial relations code",
      "ir code",
      "code on industrial relations",
    ],
    domains: ["LABOUR"],
    inForce: false,
    successorNote:
      "Enacted but not a nationwide drop-in replacement for the Industrial Disputes Act, 1947. Do not retrieve it as controlling law unless the facts are in a notified Code jurisdiction.",
  },
  {
    id: "wage_code_2019",
    shortTitle: "Code on Wages, 2019",
    year: 2019,
    aliases: ["wages code", "code on wages"],
    domains: ["LABOUR"],
    inForce: false,
    successorNote:
      "Not a nationwide replacement for the Payment of Wages Act / Minimum Wages Act until notified as such for the fact-state.",
  },
  {
    id: "ss_code_2020",
    shortTitle: "Code on Social Security, 2020",
    year: 2020,
    aliases: ["social security code"],
    domains: ["LABOUR"],
    inForce: false,
    successorNote: "Not a nationwide replacement for the Payment of Gratuity Act, 1972.",
  },
  {
    id: "osh_code_2020",
    shortTitle: "Occupational Safety, Health and Working Conditions Code, 2020",
    year: 2020,
    aliases: ["osh code", "oshwc code"],
    domains: ["LABOUR"],
    inForce: false,
  },
  {
    id: "ipc_1860",
    shortTitle: "Indian Penal Code, 1860",
    year: 1860,
    aliases: ["ipc", "indian penal code"],
    domains: ["CRIMINAL"],
    inForce: false,
    successorNote: "Substantive offences from 1 July 2024 are under the Bharatiya Nyaya Sanhita, 2023, except pending IPC cases.",
  },
  {
    id: "bns_2023",
    shortTitle: "Bharatiya Nyaya Sanhita, 2023",
    year: 2023,
    aliases: ["bns", "bharatiya nyaya sanhita", "nyaya sanhita"],
    domains: ["CRIMINAL"],
    inForce: true,
  },
  {
    id: "crpc_1973",
    shortTitle: "Code of Criminal Procedure, 1973",
    year: 1973,
    aliases: ["crpc", "cr.p.c", "code of criminal procedure"],
    domains: ["CRIMINAL"],
    inForce: false,
    successorNote: "Procedure from 1 July 2024 is under the Bharatiya Nagarik Suraksha Sanhita, 2023, except pending CrPC matters.",
  },
  {
    id: "bnss_2023",
    shortTitle: "Bharatiya Nagarik Suraksha Sanhita, 2023",
    year: 2023,
    aliases: ["bnss", "nagarik suraksha sanhita"],
    domains: ["CRIMINAL"],
    inForce: true,
  },
  {
    id: "evidence_1872",
    shortTitle: "Indian Evidence Act, 1872",
    year: 1872,
    aliases: ["evidence act", "indian evidence act"],
    domains: ["CRIMINAL", "CIVIL"],
    inForce: false,
    successorNote: "Replaced for new proceedings by the Bharatiya Sakshya Adhiniyam, 2023.",
  },
  {
    id: "bsa_2023",
    shortTitle: "Bharatiya Sakshya Adhiniyam, 2023",
    year: 2023,
    aliases: ["bsa", "sakshya adhiniyam"],
    domains: ["CRIMINAL", "CIVIL"],
    inForce: true,
  },
  {
    id: "cpa_2019",
    shortTitle: "Consumer Protection Act, 2019",
    year: 2019,
    aliases: ["consumer protection act", "cpa 2019", "copa"],
    domains: ["CONSUMER"],
    inForce: true,
    sectionHints: ["2", "35", "38", "69"],
  },
  {
    id: "constitution",
    shortTitle: "Constitution of India",
    year: 1950,
    aliases: ["constitution", "indian constitution", "constitution of india"],
    domains: ["CONSTITUTIONAL"],
    inForce: true,
    sectionHints: ["14", "19", "21", "32", "226"],
  },
  {
    id: "cpc_1908",
    shortTitle: "Code of Civil Procedure, 1908",
    year: 1908,
    aliases: ["cpc", "civil procedure code", "code of civil procedure"],
    domains: ["CIVIL"],
    inForce: true,
  },
  {
    id: "limitation_1963",
    shortTitle: "Limitation Act, 1963",
    year: 1963,
    aliases: ["limitation act"],
    domains: ["CIVIL", "PROPERTY", "LABOUR", "CONSUMER", "FAMILY"],
    inForce: true,
  },
  {
    id: "contract_1872",
    shortTitle: "Indian Contract Act, 1872",
    year: 1872,
    aliases: ["contract act", "indian contract act"],
    domains: ["CIVIL"],
    inForce: true,
  },
  {
    id: "sra_1963",
    shortTitle: "Specific Relief Act, 1963",
    year: 1963,
    aliases: ["specific relief act"],
    domains: ["CIVIL", "PROPERTY"],
    inForce: true,
  },
  {
    id: "tpa_1882",
    shortTitle: "Transfer of Property Act, 1882",
    year: 1882,
    aliases: ["tpa", "transfer of property act"],
    domains: ["PROPERTY"],
    inForce: true,
  },
  {
    id: "mh_rent_1999",
    shortTitle: "Maharashtra Rent Control Act, 1999",
    year: 1999,
    aliases: ["maharashtra rent control", "rent control act maharashtra"],
    domains: ["PROPERTY"],
    inForce: true,
  },
  {
    id: "hma_1955",
    shortTitle: "Hindu Marriage Act, 1955",
    year: 1955,
    aliases: ["hindu marriage act"],
    domains: ["FAMILY"],
    inForce: true,
  },
  {
    id: "sma_1954",
    shortTitle: "Special Marriage Act, 1954",
    year: 1954,
    aliases: ["special marriage act"],
    domains: ["FAMILY"],
    inForce: true,
  },
  {
    id: "pwdva_2005",
    shortTitle: "Protection of Women from Domestic Violence Act, 2005",
    year: 2005,
    aliases: ["domestic violence act", "pwdva", "dv act"],
    domains: ["FAMILY"],
    inForce: true,
  },
  {
    id: "epa_1986",
    shortTitle: "Environment (Protection) Act, 1986",
    year: 1986,
    aliases: ["environment protection act", "epa 1986"],
    domains: ["ENVIRONMENTAL"],
    inForce: true,
  },
  {
    id: "ngt_2010",
    shortTitle: "National Green Tribunal Act, 2010",
    year: 2010,
    aliases: ["ngt act", "national green tribunal act"],
    domains: ["ENVIRONMENTAL"],
    inForce: true,
  },
  {
    id: "ita_2000",
    shortTitle: "Information Technology Act, 2000",
    year: 2000,
    aliases: ["it act", "information technology act"],
    domains: ["CIVIL", "CRIMINAL", "CONSUMER"],
    inForce: true,
  },
  {
    id: "rti_2005",
    shortTitle: "Right to Information Act, 2005",
    year: 2005,
    aliases: ["rti act", "right to information act"],
    domains: ["CONSTITUTIONAL", "CIVIL"],
    inForce: true,
  },
];

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\b(the|act|code|of|and)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function resolveStatute(raw: string): CanonicalStatute | null {
  const needle = normalize(raw);
  if (!needle) return null;

  let best: CanonicalStatute | null = null;
  let bestScore = 0;

  for (const statute of STATUTE_REGISTRY) {
    const titles = [statute.shortTitle, ...statute.aliases].map(normalize);
    for (const title of titles) {
      if (!title) continue;
      let score = 0;
      if (title === needle) score = 1;
      else if (needle.includes(title) || title.includes(needle)) {
        score = Math.min(needle.length, title.length) / Math.max(needle.length, title.length);
      }
      if (score > bestScore) {
        bestScore = score;
        best = statute;
      }
    }
  }

  return bestScore >= 0.72 ? best : null;
}

export interface CanonicalizedAct {
  input: string;
  shortTitle: string;
  id: string;
  inForce: boolean;
  successorNote?: string;
  recognized: boolean;
}

export function canonicalizeActs(rawActs: string[]): CanonicalizedAct[] {
  const seen = new Set<string>();
  const out: CanonicalizedAct[] = [];

  for (const input of rawActs) {
    const trimmed = input.trim();
    if (!trimmed) continue;
    const hit = resolveStatute(trimmed);
    if (hit) {
      if (seen.has(hit.id)) continue;
      seen.add(hit.id);
      out.push({
        input: trimmed,
        shortTitle: hit.shortTitle,
        id: hit.id,
        inForce: hit.inForce,
        successorNote: hit.successorNote,
        recognized: true,
      });
    } else {
      out.push({
        input: trimmed,
        shortTitle: trimmed,
        id: `unverified:${normalize(trimmed)}`,
        inForce: true,
        recognized: false,
      });
    }
  }

  return out.slice(0, 4);
}

export interface ProvisionBinding {
  provision: string;
  act: string;
  actId?: string;
}

function provisionKey(provision: string): string {
  return provision
    .toLowerCase()
    .replace(/\b(article|art\.?|section|sec\.?|s\.?)\b/g, "")
    .replace(/[^a-z0-9]+/g, "")
    .trim();
}

/**
 * Bind a free-text section to the most likely canonical Act already in the case.
 * "Section 4" with both IDA and Gratuity present binds to Gratuity (hint list),
 * not IDA conciliation officers.
 */
export function bindProvisions(
  sections: string[],
  acts: CanonicalizedAct[]
): ProvisionBinding[] {
  const known = acts
    .map((act) => STATUTE_REGISTRY.find((s) => s.id === act.id))
    .filter((s): s is CanonicalStatute => Boolean(s));

  return sections.slice(0, 6).map((rawProvision) => {
    const provision = rawProvision.replace(/\s*\([^)]*\)/g, "").trim();
    const key = provisionKey(provision);
    const hinted = known.find((statute) =>
      (statute.sectionHints ?? []).some((hint) => key === hint || key.startsWith(hint))
    );
    if (hinted) {
      return { provision, act: hinted.shortTitle, actId: hinted.id };
    }
    const primary = acts.find((a) => a.recognized && a.inForce) ?? acts[0];
    return {
      provision,
      act: primary?.shortTitle ?? "",
      actId: primary?.id,
    };
  });
}
