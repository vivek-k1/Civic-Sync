"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { DebateTimeline } from "@/components/workspace/DebateTimeline";
import { JuryPropensity } from "@/components/workspace/JuryPropensity";
import { PrecedentDock } from "@/components/workspace/PrecedentDock";
import { ArgumentComposer } from "@/components/workspace/ArgumentComposer";
import {
  BriefRail,
  DocumentAttach,
  SessionShell,
} from "@/components/workspace/SessionShell";
import { useSessionEngine } from "@/hooks/use-session-engine";

export default function CourtroomPage() {
  const {
    store,
    fileInputRef,
    judgingCount,
    running,
    pair,
    sideAColorTrack,
    initializeTrial,
    deliverArgument,
    endTrial,
    stopAndReset,
    handleFileUpload,
    exportReport,
    hasResults,
    sessionStarted,
    trialReady,
  } = useSessionEngine("courtroom");

  const showComposer =
    trialReady &&
    Boolean(pair) &&
    (store.status === "ready" ||
      store.status === "deliberating" ||
      store.status === "complete" ||
      store.status === "judging");

  return (
    <SessionShell
      title="Courtroom Simulation"
      subtitle="You control every turn — sides follow the forum (workman vs management, not prosecution for labour)."
      status={store.status}
      errorMessage={store.errorMessage}
      running={running}
      judging={judgingCount > 0}
      hasResults={hasResults}
      sessionStarted={sessionStarted}
      onExport={exportReport}
      onReset={stopAndReset}
    >
      <AnimatePresence>
        {!sessionStarted && (
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            className="mx-auto max-w-2xl"
          >
            <Card>
              <CardHeader>
                <CardTitle className="text-xl font-bold">Open a Trial</CardTitle>
                <CardDescription>
                  Ground the matter in Indian Kanoon first. Arguments run only when you deliver
                  them — switch sides freely between turns.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-neutral-950">
                    Case narrative
                  </label>
                  <Textarea
                    value={store.brief}
                    onChange={(event) => store.setBrief(event.target.value)}
                    rows={7}
                    placeholder="e.g. My employer of 6 years terminated me without notice or severance after I reported unpaid overtime to HR…"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-neutral-950">
                    Optional turn cap
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="number"
                      min={0}
                      max={24}
                      value={store.rounds}
                      onChange={(event) => {
                        const value = Number(event.target.value);
                        store.setRounds(
                          Number.isFinite(value) ? Math.min(24, Math.max(0, Math.floor(value))) : 0
                        );
                      }}
                      className="w-24 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 font-mono text-sm text-neutral-950 shadow-sm focus-visible:border-neutral-950 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-neutral-950"
                    />
                    <p className="text-xs leading-relaxed text-slate-500">
                      <span className="font-semibold text-slate-700">0 = unlimited</span> — argue
                      until you click End trial. Or set any number (e.g. 5, 8, 12) as a soft cap on
                      total turns.
                    </p>
                  </div>
                </div>

                <DocumentAttach
                  fileInputRef={fileInputRef}
                  documentTitle={store.documentTitle}
                  chunkCount={store.chunks.length}
                  onUpload={handleFileUpload}
                  onRemove={() => store.setDocument(null, [])}
                />

                <Button size="lg" className="w-full" onClick={initializeTrial} disabled={running}>
                  <Play className="h-5 w-5" />
                  Open Trial (classify & ground)
                </Button>
              </CardContent>
            </Card>
          </motion.section>
        )}
      </AnimatePresence>

      {sessionStarted && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <BriefRail
            brief={store.brief}
            classification={store.classification}
            documentTitle={store.documentTitle}
            chunkCount={store.chunks.length}
          />

          <div className="space-y-5 xl:col-span-6">
            <DebateTimeline transcript={store.transcript} />
            {showComposer && pair && (
              <ArgumentComposer
                pair={pair}
                activeSide={store.activeSide}
                argueMode={store.argueMode}
                argumentDraft={store.argumentDraft}
                turnCount={store.transcript.length}
                maxTurns={store.rounds}
                delivering={store.status === "deliberating"}
                trialComplete={store.status === "complete"}
                onSideChange={store.setActiveSide}
                onModeChange={store.setArgueMode}
                onDraftChange={store.setArgumentDraft}
                onDeliver={deliverArgument}
                onEndTrial={endTrial}
              />
            )}
          </div>

          <div className="space-y-5 xl:col-span-3">
            <JuryPropensity
              scorecards={store.scorecards}
              judging={judgingCount > 0}
              sideAColorTrack={sideAColorTrack}
            />
            <PrecedentDock
              precedents={store.precedents}
              grounded={store.grounded}
              query={store.kanoonQuery}
              loading={store.status === "classifying" || store.status === "grounding"}
            />
          </div>
        </div>
      )}
    </SessionShell>
  );
}
