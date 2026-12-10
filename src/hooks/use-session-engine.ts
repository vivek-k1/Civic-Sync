"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useWorkspaceStore } from "@/store/workspace-store";
import { streamDeliberation } from "@/lib/sse";
import { parseToChunks } from "@/lib/parser";
import { courtroomPairFor } from "@/lib/personas";
import { generateTrialReport } from "@/lib/pdf-worker";
import type {
  Classification,
  DeliberateEvent,
  JudgeScorecard,
  KanoonSearchResult,
  WorkspaceMode,
} from "@/lib/types";

export const STATUS_LABELS: Record<string, string> = {
  idle: "Standing By",
  classifying: "Haiku Classifying Narrative",
  grounding: "Grounding via Indian Kanoon",
  ready: "Trial Ready — Your Move",
  deliberating: "Sonnet Counsel Deliberating",
  judging: "Judicial Node Scoring",
  complete: "Session Complete",
  error: "Engine Fault",
};

/**
 * Shared engine controller for the courtroom and deliberation pages.
 * Courtroom: initialize (classify + ground) then deliver turns interactively.
 * Deliberation: full parallel persona run via /api/deliberate.
 */
export function useSessionEngine(mode: WorkspaceMode) {
  const store = useWorkspaceStore();
  const abortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [judgingCount, setJudgingCount] = useState(0);
  const [expectedPersonas, setExpectedPersonas] = useState(0);

  useEffect(() => {
    abortRef.current?.abort();
    const actions = useWorkspaceStore.getState();
    actions.resetSession();
    actions.setMode(mode);
    setExpectedPersonas(0);
    setJudgingCount(0);
    return () => {
      abortRef.current?.abort();
    };
  }, [mode]);

  const running =
    store.status === "classifying" ||
    store.status === "grounding" ||
    store.status === "deliberating";

  const pair = useMemo(
    () => (store.classification ? courtroomPairFor(store.classification.domain) : null),
    [store.classification]
  );

  const sideAColorTrack: "prosecution" | "statute" =
    pair?.sideA.color === "prosecution" ? "prosecution" : "statute";

  const invokeJudge = useCallback(async (round: number, classification: Classification) => {
    const state = useWorkspaceStore.getState();
    const activePair = courtroomPairFor(classification.domain);
    setJudgingCount((count) => count + 1);
    try {
      const response = await fetch("/api/judge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brief: state.brief,
          classification,
          sideALabel: activePair.sideA.label,
          sideBLabel: activePair.sideB.label,
          round,
          transcript: state.transcript
            .filter((turn) => !turn.streaming)
            .map((turn) => ({
              personaLabel: turn.personaLabel,
              side: turn.side,
              content: turn.content,
              citations: turn.citations,
            })),
        }),
      });
      if (response.ok) {
        const scorecard = (await response.json()) as JudgeScorecard;
        useWorkspaceStore.getState().addScorecard(scorecard);
      }
    } catch {
      // Judge failures never halt the trial.
    } finally {
      setJudgingCount((count) => Math.max(0, count - 1));
    }
  }, []);

  /** Courtroom: classify + ground only — do not auto-run counsel. */
  const initializeTrial = useCallback(async () => {
    const { brief, chunks } = useWorkspaceStore.getState();
    const actions = useWorkspaceStore.getState();

    if (brief.trim().length < 10) {
      actions.setStatus("error", "Provide at least 10 characters of case narrative.");
      return;
    }

    actions.setMode("courtroom");
    actions.beginRun();

    let classification: Classification;
    try {
      const response = await fetch("/api/classify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ narrative: brief }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Classification failed.");
      classification = payload as Classification;
    } catch (error) {
      actions.setStatus(
        "error",
        error instanceof Error ? error.message : "Classification pipeline failed."
      );
      return;
    }

    useWorkspaceStore.getState().setClassification(classification);
    useWorkspaceStore.getState().setStatus("grounding");

    try {
      const response = await fetch("/api/kanoon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ classification }),
      });
      const dock = (await response.json()) as KanoonSearchResult;
      if (!response.ok) {
        throw new Error(
          (dock as { error?: string }).error ?? "Precedent grounding failed."
        );
      }
      useWorkspaceStore.getState().setDock(dock.results, dock.grounded, dock.query);
      // chunks stay on the store for BM25 at turn time
      void chunks;
      useWorkspaceStore.getState().setStatus("ready");
    } catch (error) {
      useWorkspaceStore.getState().setStatus(
        "error",
        error instanceof Error ? error.message : "Precedent grounding failed."
      );
    }
  }, []);

  /** Courtroom: deliver one argument for the currently selected side. */
  const deliverArgument = useCallback(async () => {
    const state = useWorkspaceStore.getState();
    const actions = useWorkspaceStore.getState();

    if (!state.classification) {
      actions.setStatus("error", "Open the trial before delivering arguments.");
      return;
    }
    if (state.status === "complete") return;
    if (state.rounds > 0 && state.transcript.length >= state.rounds) {
      actions.setStatus("error", "Turn cap reached. End the trial or raise the cap.");
      return;
    }
    if (state.argueMode === "guided" && state.argumentDraft.trim().length < 12) {
      actions.setStatus(
        "error",
        "Guided mode needs your argument points (at least a short outline)."
      );
      return;
    }

    const classification = state.classification;
    const turnNumber = state.transcript.length + 1;
    const round = Math.ceil(turnNumber / 2);
    const turnId = `turn_${turnNumber}_${state.activeSide}_${Date.now()}`;

    actions.setStatus("deliberating");

    const controller = new AbortController();
    abortRef.current = controller;

    const handleEvent = (event: DeliberateEvent) => {
      const actionsNow = useWorkspaceStore.getState();
      switch (event.type) {
        case "turn_start":
          actionsNow.beginTurn({
            id: event.turnId,
            round: event.round,
            side: event.side,
            personaId: event.personaId,
            personaLabel: event.personaLabel,
            color: event.color,
            content: "",
            citations: [],
            hasUngroundedCitations: false,
          });
          break;
        case "token":
          actionsNow.appendTurnDelta(event.turnId, event.delta);
          break;
        case "turn_complete":
          actionsNow.completeTurn(
            event.turnId,
            event.content,
            event.citations,
            event.hasUngroundedCitations,
            event.peerVerified
          );
          void invokeJudge(round, classification);
          break;
        case "done": {
          const after = useWorkspaceStore.getState();
          after.setArgumentDraft("");
          const hitCap = after.rounds > 0 && after.transcript.length >= after.rounds;
          after.setStatus(hitCap ? "complete" : "ready");
          break;
        }
        case "error":
          actionsNow.setStatus("error", event.message);
          break;
      }
    };

    await streamDeliberation(
      "/api/courtroom-turn",
      {
        brief: state.brief,
        classification,
        side: state.activeSide,
        argueMode: state.argueMode,
        userNotes: state.argumentDraft.trim() || undefined,
        round,
        turnId,
        precedents: state.precedents,
        chunks: state.chunks,
        transcript: state.transcript
          .filter((turn) => !turn.streaming)
          .map((turn) => ({
            personaLabel: turn.personaLabel,
            side: turn.side,
            content: turn.content,
          })),
      },
      {
        onEvent: handleEvent,
        onError: (error) => useWorkspaceStore.getState().setStatus("error", error.message),
        signal: controller.signal,
      }
    );
  }, [invokeJudge]);

  const endTrial = useCallback(() => {
    abortRef.current?.abort();
    const state = useWorkspaceStore.getState();
    if (state.transcript.length === 0) {
      state.setStatus("error", "Deliver at least one argument before ending the trial.");
      return;
    }
    state.setStatus("complete");
  }, []);

  /** Deliberation (and legacy batch) full run. */
  const runEngine = useCallback(async () => {
    if (mode === "courtroom") {
      await initializeTrial();
      return;
    }

    const { brief, selectedPersonaIds, rounds, chunks } = useWorkspaceStore.getState();
    const actions = useWorkspaceStore.getState();

    if (brief.trim().length < 10) {
      actions.setStatus("error", "Describe the policy or dilemma in at least 10 characters.");
      return;
    }
    if (selectedPersonaIds.length < 2) {
      actions.setStatus("error", "Select 2–4 personas for parallel deliberation.");
      return;
    }

    actions.setMode(mode);
    setExpectedPersonas(selectedPersonaIds.length);
    actions.beginRun();

    let classification: Classification;
    try {
      const response = await fetch("/api/classify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ narrative: brief }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Classification failed.");
      classification = payload as Classification;
    } catch (error) {
      actions.setStatus(
        "error",
        error instanceof Error ? error.message : "Classification pipeline failed."
      );
      return;
    }

    useWorkspaceStore.getState().setClassification(classification);
    useWorkspaceStore.getState().setStatus("grounding");

    const controller = new AbortController();
    abortRef.current = controller;

    const handleEvent = (event: DeliberateEvent) => {
      const actionsNow = useWorkspaceStore.getState();
      switch (event.type) {
        case "dock":
          actionsNow.setDock(event.precedents, event.grounded, event.query);
          actionsNow.setStatus("deliberating");
          break;
        case "persona_complete":
          actionsNow.addPersonaBrief(event.brief);
          break;
        case "synthesis_start":
          actionsNow.startSynthesis();
          break;
        case "synthesis_token":
          actionsNow.appendSynthesisDelta(event.delta);
          break;
        case "synthesis_complete":
          actionsNow.completeSynthesis(
            event.content,
            event.citations,
            event.peerVerified
          );
          break;
        case "done":
          actionsNow.setStatus("complete");
          break;
        case "error":
          actionsNow.setStatus("error", event.message);
          break;
      }
    };

    await streamDeliberation(
      "/api/deliberate",
      {
        mode,
        brief,
        classification,
        personaIds: selectedPersonaIds,
        rounds,
        chunks,
      },
      {
        onEvent: handleEvent,
        onError: (error) => useWorkspaceStore.getState().setStatus("error", error.message),
        signal: controller.signal,
      }
    );
  }, [initializeTrial, mode]);

  const stopAndReset = useCallback(() => {
    abortRef.current?.abort();
    const actions = useWorkspaceStore.getState();
    actions.resetSession();
    actions.setMode(mode);
    setExpectedPersonas(0);
    setJudgingCount(0);
  }, [mode]);

  const handleFileUpload = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;
      const text = await file.text();
      const chunks = parseToChunks(text, file.name.replace(/\.[^.]+$/, ""));
      useWorkspaceStore.getState().setDocument(file.name, chunks);
      event.target.value = "";
    },
    []
  );

  const exportReport = useCallback(() => {
    const state = useWorkspaceStore.getState();
    void generateTrialReport({
      mode,
      brief: state.brief,
      classification: state.classification,
      precedents: state.precedents,
      grounded: state.grounded,
      kanoonQuery: state.kanoonQuery,
      transcript: state.transcript,
      scorecards: state.scorecards,
      personaBriefs: state.personaBriefs,
      synthesis: state.synthesis,
    });
  }, [mode]);

  const hasResults =
    mode === "courtroom"
      ? store.transcript.length > 0
      : store.personaBriefs.length > 0 || Boolean(store.synthesis);

  const sessionStarted = store.status !== "idle";
  const trialReady =
    mode === "courtroom" &&
    (store.status === "ready" ||
      store.status === "deliberating" ||
      store.status === "complete" ||
      store.status === "judging" ||
      (store.status === "error" && Boolean(store.classification)));

  return {
    store,
    fileInputRef,
    judgingCount,
    expectedPersonas,
    running,
    pair,
    sideAColorTrack,
    runEngine,
    initializeTrial,
    deliverArgument,
    endTrial,
    stopAndReset,
    handleFileUpload,
    exportReport,
    hasResults,
    sessionStarted,
    trialReady,
  };
}
