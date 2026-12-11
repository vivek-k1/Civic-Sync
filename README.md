# Civic-Sync

Grounded Indian legal intelligence. Courtroom simulation, multi-persona deliberation, and a rights checker — every statutory or case citation must resolve against a live [Indian Kanoon](https://indiankanoon.org) dock or an uploaded BM25 document. No mock law.

| | |
| --- | --- |
| **Live demo** | https://civic-sync-lovat.vercel.app |
| **Walkthrough script** | [docs/WALKTHROUGH.md](docs/WALKTHROUGH.md) |
| **Source** | https://github.com/vivek-k1/Civic-Sync |

Civic-Sync is a simulation and research tool. It is not a law firm and not a substitute for an advocate.

## Try it

| Mode | URL | Use it when |
| --- | --- | --- |
| Landing | https://civic-sync-lovat.vercel.app | Overview and in-app guide |
| Rights Checker | https://civic-sync-lovat.vercel.app/rights-checker | A citizen needs rights, forum, evidence, and a draft notice |
| Courtroom | https://civic-sync-lovat.vercel.app/courtroom | You want an adversarial trial with scored turns |
| Deliberation | https://civic-sync-lovat.vercel.app/deliberation | A policy needs 2–4 civic perspectives |

Presentation speaker notes, demo prompts, and a 4-minute short track are in **[docs/WALKTHROUGH.md](docs/WALKTHROUGH.md)**.

## Features

This is a redevelopment of CivicSync V4 with a **legal operating layer**:

| Layer | What it does |
| --- | --- |
| Canonical statute registry | Maps aliases (“Code of Industrial Relations”) onto exact short titles and flags 2020 Labour Codes / pre-2024 IPC as not controlling |
| Forum card | Domain → real forum (Labour Court, District Consumer Commission, writ, etc.) plus who files and territorial note |
| Limitation strip | Named clocks only (e.g. CPA s. 69). Otherwise `unknown — do not invent a number` |
| Ranked dock | Union statute → Supreme Court → home High Court → other HC → tribunal → district. Off-state labour statutes dropped; district clusters collapsed |
| Domain-correct sides | Labour = Workman vs Management. Criminal = Prosecution vs Defence. Consumer = Complainant vs Opposite Party |
| Evidence / remedies / draft | Rights Checker returns a document pack, statutory relief (including quantum hints), and a one-page template notice |
| Ask CivicSync | Haiku guide widget on every page for “which mode do I open?” |
| Trial report export | Brief, dock, transcript, and jury scorecards as a local PDF |

## Architecture

| Layer | Implementation |
| --- | --- |
| Framework | Next.js 14 (App Router) · TypeScript · Tailwind · Zustand |
| Models | Haiku preferred, Sonnet backup (`src/lib/anthropic.ts`) |
| Grounding | Indian Kanoon API + Okapi BM25 over Chapter → Section → Clause chunks |
| Hosting | [Vercel](https://civic-sync-lovat.vercel.app) — API keys stay in server env vars |
| Eval | `npm run eval` — deterministic gold set (no API key) |

Keys stay server-side. `src/lib/anthropic.ts` and `src/lib/kanoon.ts` throw if imported in a browser bundle. Sessions are ephemeral (client Zustand only).

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in your keys
npm run eval                 # legal-layer gold set
npm run dev
```

| Variable | Purpose |
| --- | --- |
| `ANTHROPIC_API_KEY` | Haiku + Sonnet |
| `KANOON_API_TOKEN` | Live precedent grounding ([api.indiankanoon.org](https://api.indiankanoon.org)) |

Without `KANOON_API_TOKEN` the app still runs; the dock reports ungrounded instead of fabricating records.

## Routes

| Route | Description |
| --- | --- |
| `/` | Landing |
| `/workspace` | Courtroom · Deliberation · Rights Checker |
| `/courtroom` | Interactive trial with forum card and ranked dock |
| `/deliberation` | 2–4 civic personas + synthesizer |
| `/rights-checker` | Rights, evidence, remedies, draft template, escalation steps |
