export function LegalDisclaimer({ className }: { className?: string }) {
  return (
    <p className={className ?? "text-[11px] leading-relaxed text-slate-400"}>
      Civic-Sync is a simulation and research tool. It is not a law firm, not legal advice,
      and not a substitute for an advocate. Forum, limitation, and draft templates are
      starting points — confirm before you file.
    </p>
  );
}
