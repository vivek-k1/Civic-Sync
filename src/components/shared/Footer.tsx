import Link from "next/link";
import { BrandLogo } from "@/components/shared/BrandLogo";

export function Footer() {
  return (
    <footer className="border-t border-slate-100 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-10 sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-3 text-sm text-slate-500">
          <BrandLogo height={44} />
          <span>
            Civic-Sync — grounded in live{" "}
            <a
              href="https://indiankanoon.org"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-neutral-950 underline-offset-4 hover:underline"
            >
              Indian Kanoon
            </a>{" "}
            records.
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-5 text-xs text-slate-400">
          <Link href="/courtroom" className="hover:text-neutral-950">
            Courtroom
          </Link>
          <Link href="/deliberation" className="hover:text-neutral-950">
            Deliberation
          </Link>
          <Link href="/rights-checker" className="hover:text-neutral-950">
            Rights Checker
          </Link>
        </div>
      </div>
      <p className="mx-auto max-w-6xl px-4 pb-8 text-center text-[11px] leading-relaxed text-slate-400 sm:px-6">
        Simulation and research tool — not a law firm, not legal advice, not a substitute for an
        advocate.
      </p>
    </footer>
  );
}
