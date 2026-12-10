/**
 * Civic-Sync — Shared type contracts.
 * Single source of truth for every payload crossing the server/client boundary.
 */

/* ────────────────────────────── Classification ───────────────────────────── */

export type LegalDomain =
  | "CIVIL"
  | "CRIMINAL"
  | "LABOUR"
  | "CONSUMER"
  | "CONSTITUTIONAL"
  | "ENVIRONMENTAL"
  | "PROPERTY"
  | "FAMILY";

export type ForumKind =
  | "labour_court"
  | "industrial_tribunal"
  | "civil_court"
  | "consumer_commission"
  | "high_court_writ"
  | "sessions_court"
  | "magistrate"
  | "ngt"
  | "family_court"
  | "revenue"
  | "unknown";

export interface ForumCard {
  kind: ForumKind;
  /** e.g. "Labour Court / Industrial Tribunal, Maharashtra" */
  primary: string;
  procedure: string;
  whoFiles: string;
  territorialNote: string;
  factsState?: string;
  confidence: number;
}

export interface LimitationCard {
  period: string;
  startsFrom: string;
  condonable: boolean | null;
  statuteBasis: string;
  unknown: boolean;
  warning?: string;
}

export interface ProvisionBinding {
  provision: string;
  act: string;
  actId?: string;
}

export interface FlaggedCode {
  title: string;
  note: string;
}

export interface Classification {
  domain: LegalDomain;
  /** In-force canonical short titles only */
  coreActs: string[];
  /** Enacted but not treated as controlling (e.g. Industrial Relations Code, 2020) */
  flaggedCodes: FlaggedCode[];
  /** Specific sections/articles, e.g. "Section 25F" */
  sections: string[];
  /** Section bound to the Act it actually belongs to */
  provisions: ProvisionBinding[];
  keywords: string[];
  summary: string;
  confidence: number;
  forum: ForumCard;
  limitation: LimitationCard;
  factsState?: string;
}

export interface CourtroomPair {
  sideA: AgentPersona;
  sideB: AgentPersona;
}

/* ─────────────────────────────── Kanoon layer ────────────────────────────── */

/** judgment = case law; statute = Act / section text from doctypes:laws */
export type KanoonDocKind = "judgment" | "statute";

export type AuthorityTier =
  | "union_statute"
  | "sc"
  | "home_hc"
  | "other_hc"
  | "tribunal"
  | "district"
  | "other";

export interface KanoonJudgment {
  /** Kanoon document tracking id */
  tid: number;
  title: string;
  court: string;
  date: string;
  snippet: string;
  /** Absolute anchor → https://indiankanoon.org/doc/{tid}/ */
  url: string;
  /** Defaults to judgment for backward compatibility */
  kind?: KanoonDocKind;
  /** Hierarchy rank after dock hygiene */
  tier?: AuthorityTier;
  rankScore?: number;
  stateMatch?: boolean;
}

export interface KanoonSearchResult {
  query: string;
  grounded: boolean;
  /** Combined citeable dock (statutes + judgments) */
  results: KanoonJudgment[];
  /** Act / section documents from doctypes:laws */
  statutes: KanoonJudgment[];
  /** Case-law judgments */
  judgments: KanoonJudgment[];
  error?: string;
}

/* ──────────────────────────── Document ingestion ─────────────────────────── */

export type PolicyLevel = "document" | "chapter" | "section" | "clause";

export interface ContextChunk {
  id: string;
  level: PolicyLevel;
  /** Inherited scope path from root → node, e.g. ["Chapter II — Wages", "Section 5"] */
  path: string[];
  heading: string;
  /** Chunk text with inherited parent scope prefixed */
  text: string;
  /** The node's own raw text without inherited context */
  rawText: string;
}

/* ──────────────────────────────── Citations ──────────────────────────────── */

export interface Citation {
  kind: "kanoon" | "document";
  /** tid (kanoon) or chunk id (document) */
  ref: string;
  label: string;
  /** True when the ref resolves against the grounded dock / chunk index */
  validated: boolean;
  url?: string;
}

/* ─────────────────────────────── Deliberation ────────────────────────────── */

export type WorkspaceMode = "courtroom" | "deliberation";

export type CourtroomSide = "sideA" | "sideB";

export interface AgentPersona {
  id: string;
  label: string;
  /** Semantic color track: statute | prosecution | defence | bench | titanium */
  color: "statute" | "prosecution" | "defence" | "bench" | "titanium";
  description: string;
}

export interface TranscriptTurn {
  id: string;
  round: number;
  side?: CourtroomSide;
  personaId: string;
  personaLabel: string;
  color: AgentPersona["color"];
  content: string;
  citations: Citation[];
  hasUngroundedCitations: boolean;
  /** True when the peer model (Sonnet) confirmed dock grounding of this turn. */
  peerVerified?: boolean;
  streaming?: boolean;
}

export type ArgueMode = "guided" | "auto";

export interface DeliberateRequest {
  mode: WorkspaceMode;
  brief: string;
  classification: Classification;
  /** Mode B — 2..4 persona ids from the persona matrix */
  personaIds?: string[];
  /** Deliberation / legacy courtroom batch rounds */
  rounds?: number;
  /** Pre-parsed hierarchical chunks of an uploaded policy (ephemeral, never persisted) */
  chunks?: ContextChunk[];
}

/** Single interactive courtroom turn — user chooses side + guided/auto. */
export interface CourtroomTurnRequest {
  brief: string;
  classification: Classification;
  side: CourtroomSide;
  /** guided = expand user notes into counsel speech; auto = AI invents the turn */
  argueMode: ArgueMode;
  /** User's points / draft — required for guided, optional hint for auto */
  userNotes?: string;
  round: number;
  turnId: string;
  precedents: KanoonJudgment[];
  chunks?: ContextChunk[];
  /** Prior completed turns for rebuttal context */
  transcript: Array<{
    personaLabel: string;
    side?: CourtroomSide;
    content: string;
  }>;
}

/* ──────────────────────────────── Judge node ─────────────────────────────── */

export interface SideScore {
  /** P_statute — statutory anchoring, 0..100 */
  statute: number;
  /** P_precedent — precedent strength, 0..100 */
  precedent: number;
  /** P_factual — factual coherence, 0..100 */
  factual: number;
  /** S_jury = 0.4·P_statute + 0.4·P_precedent + 0.2·P_factual */
  composite: number;
  reasoning: string;
}

export interface JudgeScorecard {
  round: number;
  sideA: SideScore;
  sideB: SideScore;
  sideALabel: string;
  sideBLabel: string;
  /** e.g. "Leaning Prosecution" | "Evenly Balanced" */
  leaning: string;
  /** Titles of citations that failed dock validation this round */
  unsupportedCitations: string[];
  /** clean → "No unsupported citations detected this round." */
  integrity: "clean" | "warning";
}

export interface JudgeRequest {
  brief: string;
  classification: Classification;
  sideALabel: string;
  sideBLabel: string;
  round: number;
  transcript: Array<{
    personaLabel: string;
    side?: CourtroomSide;
    content: string;
    citations: Citation[];
  }>;
}

/* ─────────────────────────────── Synthesis (Mode B) ──────────────────────── */

export interface PersonaBrief {
  personaId: string;
  personaLabel: string;
  color: AgentPersona["color"];
  content: string;
  citations: Citation[];
  /** True when the peer model (Sonnet) confirmed dock grounding of this brief. */
  peerVerified?: boolean;
}

/* ─────────────────────────────── Rights checker ──────────────────────────── */

export interface RightsCitation {
  title: string;
  tid: number;
  url: string;
}

export interface CitizenRight {
  title: string;
  explanation: string;
  /** Statute, section, or verified judgment that grounds this right — empty if none verified */
  basis: string;
}

export interface RightsStep {
  order: number;
  title: string;
  description: string;
  authority: string;
  timeframe: string;
  citations: RightsCitation[];
}

export interface EvidenceItem {
  title: string;
  why: string;
  typicallyHeldBy: string;
}

export interface RemedyItem {
  title: string;
  description: string;
  /** Formula or "unknown — do not invent" */
  quantumHint: string;
  basis: string;
}

export type DraftKind =
  | "legal_notice"
  | "conciliation_application"
  | "consumer_complaint"
  | "other";

export interface DraftNotice {
  kind: DraftKind;
  title: string;
  body: string;
  basedOnTids: number[];
}

export interface RightsResponse {
  situation: string;
  /** Plain-language overall answer shown at the top of Rights Checker. */
  summary?: string;
  domain: LegalDomain;
  statutes: string[];
  rights: CitizenRight[];
  steps: RightsStep[];
  grounded: boolean;
  forum?: ForumCard;
  limitation?: LimitationCard;
  evidence: EvidenceItem[];
  remedies: RemedyItem[];
  draft?: DraftNotice;
  flaggedCodes?: FlaggedCode[];
}

/* ──────────────────────────────── SSE events ─────────────────────────────── */

export type DeliberateEvent =
  | { type: "dock"; precedents: KanoonJudgment[]; grounded: boolean; query: string }
  | { type: "turn_start"; turnId: string; round: number; side?: CourtroomSide; personaId: string; personaLabel: string; color: AgentPersona["color"] }
  | { type: "token"; turnId: string; delta: string }
  | {
      type: "turn_complete";
      turnId: string;
      content: string;
      citations: Citation[];
      hasUngroundedCitations: boolean;
      peerVerified?: boolean;
    }
  | { type: "persona_complete"; brief: PersonaBrief }
  | { type: "synthesis_start" }
  | { type: "synthesis_token"; delta: string }
  | {
      type: "synthesis_complete";
      content: string;
      citations: Citation[];
      peerVerified?: boolean;
    }
  | { type: "done" }
  | { type: "error"; message: string };
