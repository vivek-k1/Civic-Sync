"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MessageSquareText, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AssistantMarkdown } from "@/components/shared/AssistantMarkdown";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { cn } from "@/lib/utils";

interface ChatTurn {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const SUGGESTIONS = [
  "How does Courtroom mode work?",
  "What is the Rights Checker for?",
  "When should I use Deliberation?",
  "How does Kanoon grounding work?",
] as const;

const WELCOME = `## CivicSync Guide

Ask about Indian law concepts or how to use **Courtroom**, **Deliberation**, or **Rights Checker**. Answers stay short, structured, and practical.

→ Try a suggestion below, or type your own question.`;

export function AssistantWidget() {
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [turns, setTurns] = useState<ChatTurn[]>([
    { id: "welcome", role: "assistant", content: WELCOME },
  ]);

  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
    const t = window.setTimeout(() => inputRef.current?.focus(), 80);
    return () => window.clearTimeout(t);
  }, [open, turns, busy]);

  const send = useCallback(
    async (raw: string) => {
      const content = raw.trim();
      if (!content || busy) return;

      setError(null);
      setInput("");
      const userTurn: ChatTurn = {
        id: `u-${Date.now()}`,
        role: "user",
        content,
      };
      setTurns((prev) => [...prev, userTurn]);
      setBusy(true);

      try {
        const history = [...turns, userTurn]
          .filter((t) => t.id !== "welcome")
          .map((t) => ({ role: t.role, content: t.content }));

        const res = await fetch("/api/assistant", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: history }),
        });
        const data = (await res.json()) as { reply?: string; error?: string };
        if (!res.ok || !data.reply) {
          throw new Error(data.error ?? "Assistant unavailable.");
        }
        setTurns((prev) => [
          ...prev,
          { id: `a-${Date.now()}`, role: "assistant", content: data.reply! },
        ]);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      } finally {
        setBusy(false);
      }
    },
    [busy, turns]
  );

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send(input);
    }
  };

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[60] flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      <AnimatePresence>
        {open && (
          <motion.div
            id={panelId}
            role="dialog"
            aria-label="CivicSync Guide"
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="pointer-events-auto flex h-[min(560px,70vh)] w-[min(100vw-2.5rem,380px)] flex-col overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-float-lg"
          >
            <header className="flex items-center justify-between gap-3 border-b border-slate-100 bg-gradient-to-br from-lavender-soft/80 via-white to-white px-4 py-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <BrandLogo height={32} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-neutral-950">
                    Ask CivicSync
                  </p>
                  <p className="truncate font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Haiku guide · Law &amp; app
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-9 w-9 shrink-0"
                aria-label="Close assistant"
                onClick={() => setOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </header>

            <div
              ref={listRef}
              className="flex-1 space-y-3 overflow-y-auto px-4 py-4"
            >
              {turns.map((turn) => (
                <div
                  key={turn.id}
                  className={cn(
                    "flex",
                    turn.role === "user" ? "justify-end" : "justify-start"
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[94%] rounded-2xl px-3.5 py-3",
                      turn.role === "user"
                        ? "whitespace-pre-wrap bg-neutral-950 text-sm leading-relaxed text-white"
                        : "border border-slate-100 bg-white shadow-soft"
                    )}
                  >
                    {turn.role === "user" ? (
                      turn.content
                    ) : (
                      <AssistantMarkdown content={turn.content} />
                    )}
                  </div>
                </div>
              ))}

              {busy && (
                <div className="flex justify-start">
                  <div className="rounded-2xl border border-slate-100 bg-slate-50/80 px-3.5 py-2.5 text-sm text-slate-500">
                    Thinking…
                  </div>
                </div>
              )}

              {!busy && turns.length <= 1 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => void send(s)}
                      className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-left text-xs font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-neutral-950"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-slate-100 p-3">
              {error && (
                <p className="mb-2 rounded-xl border border-rose/30 bg-rose-soft px-3 py-2 text-xs text-rose-ink">
                  {error}
                </p>
              )}
              <div className="flex items-end gap-2">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={onKeyDown}
                  rows={1}
                  disabled={busy}
                  placeholder="Ask about law or CivicSync…"
                  className="max-h-28 min-h-[44px] flex-1 resize-none rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-neutral-950 shadow-sm placeholder:text-slate-400 focus-visible:border-neutral-950 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-neutral-950 disabled:opacity-50"
                />
                <Button
                  type="button"
                  size="icon"
                  className="h-11 w-11 shrink-0"
                  disabled={busy || !input.trim()}
                  aria-label="Send message"
                  onClick={() => void send(input)}
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
              <p className="mt-2 px-0.5 text-[10px] leading-snug text-slate-400">
                Powered by Claude  · Grounded for CivicSync workflows
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={open ? "Close Ask CivicSync" : "Open Ask CivicSync"}
        onClick={() => setOpen((v) => !v)}
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.97 }}
        className={cn(
          "pointer-events-auto inline-flex h-12 items-center gap-2.5 rounded-full bg-neutral-950 px-5 text-sm font-semibold tracking-wide text-white shadow-float transition hover:bg-neutral-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2",
          open && "bg-neutral-800"
        )}
      >
        {open ? (
          <X className="h-4 w-4 text-lavender" aria-hidden />
        ) : (
          <MessageSquareText className="h-4 w-4 text-lavender" aria-hidden />
        )}
        {open ? "CLOSE" : "ASK CIVICSYNC"}
      </motion.button>
    </div>
  );
}
