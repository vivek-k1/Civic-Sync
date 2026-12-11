# Civic-Sync — presentation walkthrough

**Live demo:** https://civic-sync-lovat.vercel.app  
**Repo:** https://github.com/vivek-k1/Civic-Sync

Use this as a speaker script. Target length is **8–10 minutes**. Lines in quotes are meant to be spoken. Bracketed cues are for you, not the audience.

Civic-Sync is a simulation and research tool. It is not a law firm, not legal advice, and not a substitute for an advocate. Say that once near the start and once at the close.

---

## 0. Setup (before you share the screen)

1. Open [civic-sync-lovat.vercel.app](https://civic-sync-lovat.vercel.app) in a clean tab.
2. Keep three extra tabs ready:
   - [Rights Checker](https://civic-sync-lovat.vercel.app/rights-checker)
   - [Courtroom](https://civic-sync-lovat.vercel.app/courtroom)
   - [Deliberation](https://civic-sync-lovat.vercel.app/deliberation)
3. If a run is slow, say so: long Kanoon searches can take a minute on Hobby hosting. Do not refresh.

Suggested demo facts (copy-paste):

**Rights Checker**

> My landlord in Pune is refusing to return my security deposit two months after I vacated the flat, despite a clean handover and no pending dues.

**Courtroom**

> A workman in Maharashtra was terminated without notice or retrenchment compensation after five years of continuous service. Management says the plant was downsizing.

**Deliberation**

> The state proposes mandatory registration and a per-ride welfare cess on all app-based gig platforms.

---

## 1. Opening (45 seconds)

[SCREEN: landing page]

> Civic-Sync is grounded Indian legal intelligence. It helps a citizen, a student, or a researcher check what the law actually says — without invented case names and without fake section numbers.

> Three products, one rule: every statutory or case citation must resolve against a live Indian Kanoon record, or against a document you uploaded. If it is not in a verified record, it does not appear on the screen.

> We are not a law firm. This is a simulation and research tool. Forum, limitation, and draft notices are starting points — you still confirm with an advocate before you file.

Point at the three buttons: **Start Courtroom**, **AI Deliberation**, **Rights Checker**.

---

## 2. Why it exists (45 seconds)

[SCREEN: stay on landing; scroll the pipeline strip]

> Most legal chatbots will happily quote a Supreme Court case that does not exist. Civic-Sync is built the other way around.

Walk the five pipeline stages:

1. **Narrative intake** — you describe a real problem in plain language.
2. **Legal OS layer** — the server maps the story onto a domain, a real forum, a limitation clock, and canonical Act titles. Aliases like “Code of Industrial Relations” are corrected. 2020 Labour Codes and pre-2024 IPC are flagged as not controlling.
3. **Ranked dock** — Indian Kanoon results are ordered: Union statute → Supreme Court → home High Court → other High Courts → tribunal → district. Off-state labour statutes are dropped.
4. **Sonnet deliberation** — either two sides argue a trial, or 2–4 civic personas brief a policy.
5. **Judicial scoring** — after courtroom turns, a Haiku judge scores statute, precedent, and facts. Composite: `S = 0.4·Pₛ + 0.4·Pₚ + 0.2·P𝒻`.

> Keys never leave the server. Anthropic and Kanoon tokens are not sent to the browser.

---

## 3. Landing features (30 seconds)

[SCREEN: scroll the bento grid]

Call out six capabilities, one sentence each:

| Feature | What to say |
| --- | --- |
| Hierarchical BM25 | Policies parse as Chapter → Section → Clause so retrieval keeps parent context. |
| Adversarial courtroom | Dual counsel. Every claim pinned to a verified Kanoon document id. |
| Multi-persona deliberation | 2–4 civic seats. A synthesizer drops uncited claims. |
| Rights Checker | Plain-language rights, then a chronological checklist. |
| Haiku jury node | Live propensity after every courtroom turn. |
| Trial report export | Brief, dock, transcript, and scorecards as a print-ready PDF. |

---

## 4. Ask CivicSync (30 seconds)

[CLICK: the chat widget on the right]

> This is a Haiku guide for the app and for Indian law concepts. It will not run a full trial for you — it tells you which mode to open.

Try one suggestion: **“What is the Rights Checker for?”**

> Use this when the audience asks “where do I start?” Then jump into the product.

---

## 5. Rights Checker — citizen walkthrough (2.5 minutes)

This is the hero demo. Use it first if time is short.

[CLICK: Rights Checker in the navbar, or `/rights-checker`]

> A citizen should not have to know the name of the Act before they know they have a right. You describe the problem. The app classifies it, searches Indian Kanoon, and returns a checklist — not an essay.

[PASTE the Pune deposit prompt]  
[CLICK: **Check My Rights**]

While it loads, narrate the stages:

1. Classifying the situation
2. Boolean queries to Indian Kanoon
3. Identifying enforceable rights
4. Compiling a realistic action checklist

When the result lands, walk **top to bottom**. Do not skip the summary.

### What to show

1. **Your answer** — one overall paragraph. This is the thing a nervous user reads first.
2. **Your rights** — numbered entitlements with a statutory or case basis.
3. **What to do next** — ordered steps with authority, timeframe, and live Kanoon links.
4. **Forum & procedure** — which body actually hears this (for a deposit dispute, often a District Consumer Commission or civil court), who files, territorial note.
5. **Limitation** — a named clock only. If the statute is unclear, the app says `unknown — do not invent a number` instead of guessing 30 days.
6. **Evidence pack** — what to gather and who usually holds it (rent agreement, handover letter, bank proof).
7. **Remedies** — statutory relief plus a quantum hint, or an honest unknown.
8. **Draft template** — a one-page legal notice / complaint the user can copy. Markdown is rendered as a document, not a stack of raw cards.

> Every citation is a real Indian Kanoon URL. If grounding fails, the UI says so. It does not invent a case id to look complete.

**Uses:** security deposits, illegal termination, consumer refunds, workplace dues, FIR / constitutional first-aid. Anyone who needs “what can I do on Monday morning?”

---

## 6. Courtroom — adversarial walkthrough (2.5 minutes)

[CLICK: Courtroom]

> Rights Checker is for the citizen. Courtroom is for the student, the mooter, and the researcher who wants to stress-test a fact pattern.

> You control every turn. Sides follow the forum. A labour matter is Workman versus Management — not Prosecution versus Defence.

[PASTE the Maharashtra termination prompt]  
Optional: attach a PDF policy or standing order.  
[CLICK: start / open the trial]

Show, in order:

1. **Forum card** — Labour Court / Industrial Tribunal, who files, state.
2. **Limitation strip** — named clock or unknown.
3. **Ranked dock** — statutes and judgments with Kanoon ids. Click one title to prove it is a live record.
4. **Argument composer** — pick a side. **Guided** expands your notes into counsel speech. **Auto** lets the model argue from the dock.
5. **Deliver a turn** on Side A, then Side B.
6. **Jury propensity** — statute / precedent / factual scores, composite, and a lean (for example “Leaning Workman”).
7. **Integrity** — unsupported citations are listed. Clean rounds say so explicitly.
8. **Export Report** — brief, dock, transcript, scorecards as a local PDF.

> The model is not allowed to win by citing a case that is not on the dock. That is the product.

**Uses:** classroom moots, “what would the other side say?”, checking whether a theory survives real precedent, generating a grounded trial report.

---

## 7. Deliberation — policy walkthrough (1.5 minutes)

[CLICK: Deliberation]

> Courtroom is two parties. Deliberation is civic society. You pick two to four seats, they brief in parallel, and a Master Synthesizer keeps only what is cited.

Personas you can name:

- University Student
- Police Officer
- Gig Worker
- Urban Tenant
- Legal Compliance Expert
- Small Business Owner
- Senior Citizen
- Environmental Advocate

[PASTE the gig-platform cess prompt]  
[SELECT: Gig Worker, Small Business Owner, Legal Compliance Expert]  
[CLICK: start]

Show:

1. Each persona brief, with citations.
2. The **synthesis** — uncited claims dropped.
3. The same **ranked dock** and optional uploaded policy (BM25 over Chapter → Section → Clause).
4. **Export** if you want a leave-behind.

**Uses:** policy class, campus debate, NGO / student-government memos, “who is helped and who is hurt, according to the actual statute.”

---

## 8. Who it is for (30 seconds)

| Audience | What they open | What they walk away with |
| --- | --- | --- |
| Citizen | Rights Checker | Rights, forum, evidence, draft notice |
| Law / civic student | Courtroom | Grounded moot, jury scores, PDF report |
| Policy student / club | Deliberation | Multi-stakeholder brief with sources |
| Researcher | Any mode + upload | BM25 over their own document, Kanoon dock |

> One app, three doors. The legal operating layer is shared so a labour story never gets criminal side labels, and a consumer deposit never invents a High Court writ.

---

## 9. What we refuse to fake (30 seconds)

Say this even if you are over time:

> Canonical Act titles only. Flagged codes stay flagged. Limitation periods are named or marked unknown. Embeddings and raw API keys never reach the client. Sessions live in the browser — we do not store your case on a server.

If someone asks about stack: Next.js 14, TypeScript, Claude Haiku for speed and the judge node, Claude Sonnet for counsel and synthesis, Indian Kanoon for grounding, Vercel for hosting. Eval gold set runs with `npm run eval` and needs no API key.

---

## 10. Close (20 seconds)

[SCREEN: back to landing, or Rights Checker result]

> Civic-Sync does not replace an advocate. It stops you from walking into one with a hallucinated citation.

> Live app: civic-sync-lovat.vercel.app. Source: github.com/vivek-k1/Civic-Sync.

Thank the audience. Offer a Q&A.

---

## Q&A pocket answers

**Is this legal advice?**  
No. Simulation and research only. Confirm before you file.

**What if Kanoon is down?**  
The dock reports ungrounded. The app does not fabricate records to fill the gap.

**Why Haiku and Sonnet?**  
Haiku for classification, judge scoring, and the in-app guide. Sonnet for courtroom turns, persona briefs, and synthesis.

**Can I upload my own Act or policy?**  
Yes, in Courtroom and Deliberation. Chunks are hierarchical BM25 and never persisted.

**Where are the API keys?**  
Server-only environment variables on Vercel. The client never receives Anthropic or Kanoon tokens.

**Does a guest see face embeddings / private media?**  
Not applicable — this product is legal intelligence, not the older CivicSync media stack.

---

## Short track (4 minutes)

If the slot is tiny:

1. Landing hook (30s)
2. Rights Checker full result (2 min)
3. Click one Kanoon link to prove grounding (20s)
4. Courtroom forum + dock + one turn (1 min)
5. Close with disclaimer + URLs (10s)

Skip Deliberation; mention it exists.
