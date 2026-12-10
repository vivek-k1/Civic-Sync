"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PersonaMatrix } from "@/components/workspace/PersonaMatrix";
import { PrecedentDock } from "@/components/workspace/PrecedentDock";
import { SynthesisPanel } from "@/components/workspace/SynthesisPanel";
import {
  BriefRail,
  DocumentAttach,
  SessionShell,
} from "@/components/workspace/SessionShell";
import { useSessionEngine } from "@/hooks/use-session-engine";

export default function DeliberationPage() {
  const {
    store,
    fileInputRef,
    expectedPersonas,
    running,
    runEngine,
    stopAndReset,
    handleFileUpload,
    exportReport,
    hasResults,
    sessionStarted,
  } = useSessionEngine("deliberation");

  return (
    <SessionShell
      title="AI Deliberation"
      subtitle="2–4 civic personas evaluate a policy in parallel — cross-verified by a Master Synthesizer."
      status={store.status}
      errorMessage={store.errorMessage}
      running={running}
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
            className="mx-auto max-w-3xl"
          >
            <Card>
              <CardHeader>
                <CardTitle className="text-xl font-bold">Start a Deliberation</CardTitle>
                <CardDescription>
                  Pick the perspectives that matter, then let Sonnet brief each one and
                  synthesize a grounded overview.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-neutral-950">
                    Policy or civic dilemma under review
                  </label>
                  <Textarea
                    value={store.brief}
                    onChange={(event) => store.setBrief(event.target.value)}
                    rows={6}
                    placeholder="e.g. The state proposes mandatory registration and a per-ride welfare cess on all app-based gig platforms…"
                  />
                </div>

                <PersonaMatrix
                  selectedIds={store.selectedPersonaIds}
                  onToggle={store.togglePersona}
                />

                <DocumentAttach
                  fileInputRef={fileInputRef}
                  documentTitle={store.documentTitle}
                  chunkCount={store.chunks.length}
                  onUpload={handleFileUpload}
                  onRemove={() => store.setDocument(null, [])}
                />

                <Button size="lg" className="w-full" onClick={runEngine}>
                  <Play className="h-5 w-5" />
                  Initialize Deliberation Engine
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
            briefLabel="Policy Brief"
          />

          <div className="xl:col-span-6">
            <SynthesisPanel
              briefs={store.personaBriefs}
              expectedCount={expectedPersonas}
              synthesis={store.synthesis}
              synthesisCitations={store.synthesisCitations}
              synthesisStreaming={store.synthesisStreaming}
              synthesisPeerVerified={store.synthesisPeerVerified}
            />
          </div>

          <div className="space-y-5 xl:col-span-3">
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
