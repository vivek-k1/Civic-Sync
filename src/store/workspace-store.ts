/**
 * CivicSync V4 — Ephemeral workspace state matrix (Zustand).
 *
 * This store is the ONLY durable home of simulation state; the backend is
 * fully stateless and releases all request memory after final JSON/SSE
 * transmission. Resetting the store irreversibly clears the session.
 */
import { create } from "zustand";
import type {
  Classification,
  ContextChunk,
  JudgeScorecard,
  KanoonJudgment,
  PersonaBrief,
  TranscriptTurn,
  WorkspaceMode,
  Citation,
  ArgueMode,
  CourtroomSide,
} from "@/lib/types";

export type EngineStatus =
  | "idle"
  | "classifying"
  | "grounding"
  | "ready"
  | "deliberating"
  | "judging"
  | "complete"
  | "error";

interface WorkspaceState {
  /* setup */
  mode: WorkspaceMode;
  brief: string;
  /** Optional soft cap on total argument turns (0 = unlimited until End Trial) */
  rounds: number;
  selectedPersonaIds: string[];
  documentTitle: string | null;
  chunks: ContextChunk[];

  /* courtroom interactive */
  activeSide: CourtroomSide;
  argueMode: ArgueMode;
  argumentDraft: string;

  /* engine */
  status: EngineStatus;
  errorMessage: string | null;
  classification: Classification | null;

  /* grounding */
  precedents: KanoonJudgment[];
  grounded: boolean;
  kanoonQuery: string | null;

  /* courtroom */
  transcript: TranscriptTurn[];
  scorecards: JudgeScorecard[];

  /* deliberation */
  personaBriefs: PersonaBrief[];
  synthesis: string;
  synthesisCitations: Citation[];
  synthesisStreaming: boolean;
  /** Peer-model (Sonnet) confirmed the synthesizer overview. */
  synthesisPeerVerified: boolean;

  /* actions */
  setMode: (mode: WorkspaceMode) => void;
  setBrief: (brief: string) => void;
  setRounds: (rounds: number) => void;
  setActiveSide: (side: CourtroomSide) => void;
  setArgueMode: (mode: ArgueMode) => void;
  setArgumentDraft: (draft: string) => void;
  togglePersona: (id: string) => void;
  setDocument: (title: string | null, chunks: ContextChunk[]) => void;
  setStatus: (status: EngineStatus, errorMessage?: string | null) => void;
  setClassification: (classification: Classification) => void;
  setDock: (precedents: KanoonJudgment[], grounded: boolean, query: string) => void;
  beginTurn: (turn: TranscriptTurn) => void;
  appendTurnDelta: (turnId: string, delta: string) => void;
  completeTurn: (
    turnId: string,
    content: string,
    citations: Citation[],
    hasUngroundedCitations: boolean,
    peerVerified?: boolean
  ) => void;
  addScorecard: (scorecard: JudgeScorecard) => void;
  addPersonaBrief: (brief: PersonaBrief) => void;
  startSynthesis: () => void;
  appendSynthesisDelta: (delta: string) => void;
  completeSynthesis: (
    content: string,
    citations: Citation[],
    peerVerified?: boolean
  ) => void;
  /** Clear prior results and enter classifying in one atomic update (no idle flash). */
  beginRun: () => void;
  resetSession: () => void;
}

const initialEngineState = {
  status: "idle" as EngineStatus,
  errorMessage: null as string | null,
  classification: null as Classification | null,
  precedents: [] as KanoonJudgment[],
  grounded: false,
  kanoonQuery: null as string | null,
  transcript: [] as TranscriptTurn[],
  scorecards: [] as JudgeScorecard[],
  personaBriefs: [] as PersonaBrief[],
  synthesis: "",
  synthesisCitations: [] as Citation[],
  synthesisStreaming: false,
  synthesisPeerVerified: false,
};

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  mode: "courtroom",
  brief: "",
  rounds: 0,
  selectedPersonaIds: [],
  documentTitle: null,
  chunks: [],
  activeSide: "sideA",
  argueMode: "guided",
  argumentDraft: "",
  ...initialEngineState,

  setMode: (mode) => set({ mode }),
  setBrief: (brief) => set({ brief }),
  setRounds: (rounds) => set({ rounds }),
  setActiveSide: (activeSide) => set({ activeSide }),
  setArgueMode: (argueMode) => set({ argueMode }),
  setArgumentDraft: (argumentDraft) => set({ argumentDraft }),

  togglePersona: (id) =>
    set((state) => {
      const active = state.selectedPersonaIds.includes(id);
      if (active) {
        return { selectedPersonaIds: state.selectedPersonaIds.filter((p) => p !== id) };
      }
      if (state.selectedPersonaIds.length >= 4) return state;
      return { selectedPersonaIds: [...state.selectedPersonaIds, id] };
    }),

  setDocument: (documentTitle, chunks) => set({ documentTitle, chunks }),

  setStatus: (status, errorMessage = null) => set({ status, errorMessage }),

  setClassification: (classification) => set({ classification }),

  setDock: (precedents, grounded, kanoonQuery) => set({ precedents, grounded, kanoonQuery }),

  beginTurn: (turn) =>
    set((state) => ({ transcript: [...state.transcript, { ...turn, streaming: true }] })),

  appendTurnDelta: (turnId, delta) =>
    set((state) => ({
      transcript: state.transcript.map((turn) =>
        turn.id === turnId ? { ...turn, content: turn.content + delta } : turn
      ),
    })),

  completeTurn: (turnId, content, citations, hasUngroundedCitations, peerVerified) =>
    set((state) => ({
      transcript: state.transcript.map((turn) =>
        turn.id === turnId
          ? {
              ...turn,
              content,
              citations,
              hasUngroundedCitations,
              peerVerified: peerVerified ?? false,
              streaming: false,
            }
          : turn
      ),
    })),

  addScorecard: (scorecard) =>
    set((state) => ({ scorecards: [...state.scorecards, scorecard] })),

  addPersonaBrief: (brief) =>
    set((state) => ({ personaBriefs: [...state.personaBriefs, brief] })),

  startSynthesis: () => set({ synthesisStreaming: true, synthesis: "" }),

  appendSynthesisDelta: (delta) =>
    set((state) => ({ synthesis: state.synthesis + delta })),

  completeSynthesis: (synthesis, synthesisCitations, peerVerified = false) =>
    set({
      synthesis,
      synthesisCitations,
      synthesisStreaming: false,
      synthesisPeerVerified: peerVerified,
    }),

  beginRun: () =>
    set({
      ...initialEngineState,
      status: "classifying",
      argumentDraft: "",
    }),

  resetSession: () =>
    set({
      ...initialEngineState,
      argumentDraft: "",
      activeSide: "sideA",
      argueMode: "guided",
    }),
}));
