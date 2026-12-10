/**
 * CivicSync V4 — Judicial Feasibility & Research Brief (print-ready).
 *
 * Layout rules:
 *  - One major topic per page (generous whitespace, never cramped)
 *  - No raw query/JSON dumps
 *  - Helvetica-safe ASCII for status lines (no unicode checkmarks)
 *  - Double-line frame + institutional footer on every page
 */
import { jsPDF } from "jspdf";
import type {
  Classification,
  JudgeScorecard,
  KanoonJudgment,
  PersonaBrief,
  TranscriptTurn,
  WorkspaceMode,
  Citation,
} from "@/lib/types";
import { CITATION_RE } from "@/lib/citations";
import { stripMarkdown } from "@/lib/utils";

export interface TrialReportPayload {
  mode: WorkspaceMode;
  brief: string;
  classification: Classification | null;
  precedents: KanoonJudgment[];
  grounded: boolean;
  kanoonQuery?: string | null;
  transcript: TranscriptTurn[];
  scorecards: JudgeScorecard[];
  personaBriefs: PersonaBrief[];
  synthesis: string;
}

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const OUTER = 24;
const INNER = 29;
const MARGIN = 56;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_LINE_Y = PAGE_H - 44;
const FOOTER_TEXT_Y = PAGE_H - 31;
const CONTENT_BOTTOM = FOOTER_LINE_Y - 18;

const INK = {
  black: "#0A0A0A",
  body: "#1A1A1A",
  muted: "#6B7280",
  faint: "#9CA3AF",
  box: "#F4F5F7",
  boxBorder: "#E5E7EB",
  prosecution: "#9F1239",
  defence: "#1E3A8A",
  white: "#FFFFFF",
} as const;

/** Strip glyphs Helvetica cannot encode (avoids the garbled "V&E&R&I&F&I&E&D" bug). */
function asciiSafe(text: string): string {
  return text
    .replace(/[✓✔☑]/g, "")
    .replace(/[•·∙]/g, "-")
    .replace(/[—–]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^\x09\x0A\x0D\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function humanizeCitations(content: string): string {
  return asciiSafe(
    stripMarkdown(content)
      .replace(new RegExp(CITATION_RE.source, "g"), (_m, _kind, _ref, label) =>
        String(label).trim()
      )
      .replace(/\s+/g, " ")
      .trim()
  );
}

function extractCitationTags(content: string, citations: Citation[]): string[] {
  const fromMarkers: string[] = [];
  for (const match of content.matchAll(new RegExp(CITATION_RE.source, "g"))) {
    const kind = match[1];
    const ref = match[2].trim();
    const label = asciiSafe(match[3].trim());
    fromMarkers.push(kind === "CITE" ? `#${ref} - ${label}` : `DOC ${ref} - ${label}`);
  }
  if (fromMarkers.length) return fromMarkers;
  return citations.map((c) =>
    c.kind === "kanoon"
      ? `#${c.ref} - ${asciiSafe(c.label)}`
      : `DOC ${c.ref} - ${asciiSafe(c.label)}`
  );
}

function filingReference(): string {
  const a = Math.random().toString(16).slice(2, 5).toUpperCase();
  const b = Math.random().toString(16).slice(2, 6).toUpperCase();
  return `CS-${a}-${b}`;
}

function sessionId(): string {
  return Math.random().toString(16).slice(2, 14);
}

function titleCaseDomain(domain: string): string {
  return domain.charAt(0) + domain.slice(1).toLowerCase();
}

function courtHierarchy(court: string): string {
  const c = court.toLowerCase();
  if (c.includes("supreme")) return "Supreme Court";
  if (c.includes("high")) return "High Court";
  if (c.includes("tribunal") || c.includes("commission")) return "Tribunal / Commission";
  if (c.includes("district") || c.includes("sessions")) return "District / Sessions";
  return "Court of Record";
}

function courtWeight(court: string): string {
  const h = courtHierarchy(court);
  if (h === "Supreme Court") return "1.00";
  if (h === "High Court") return "0.85";
  if (h === "Tribunal / Commission") return "0.70";
  return "0.55";
}

class BriefBuilder {
  readonly doc: jsPDF;
  y: number;
  filing = "";
  private sectionIndex = 0;

  constructor() {
    this.doc = new jsPDF({ unit: "pt", format: "a4", compress: true });
    this.y = MARGIN;
  }

  /** Always begin the next major topic on a fresh page. */
  newTopicPage() {
    this.doc.addPage();
    this.y = MARGIN + 8;
  }

  ensureRoom(needed: number) {
    if (this.y + needed > CONTENT_BOTTOM) {
      this.doc.addPage();
      this.y = MARGIN + 8;
    }
  }

  drawPageFrame() {
    const d = this.doc;
    d.setDrawColor(INK.black);
    d.setLineWidth(1.0);
    d.rect(OUTER, OUTER, PAGE_W - OUTER * 2, PAGE_H - OUTER * 2);
    d.setLineWidth(0.3);
    d.rect(INNER, INNER, PAGE_W - INNER * 2, PAGE_H - INNER * 2);
  }

  rule(weight = 1.2) {
    this.ensureRoom(10);
    this.doc.setDrawColor(INK.black);
    this.doc.setLineWidth(weight);
    this.doc.line(MARGIN, this.y, PAGE_W - MARGIN, this.y);
    this.y += 14;
  }

  thinRule() {
    this.ensureRoom(12);
    this.doc.setDrawColor(INK.boxBorder);
    this.doc.setLineWidth(0.4);
    this.doc.line(MARGIN, this.y, PAGE_W - MARGIN, this.y);
    this.y += 14;
  }

  centered(
    text: string,
    size: number,
    opts: { bold?: boolean; italic?: boolean; color?: string; font?: "times" | "helvetica" } = {}
  ) {
    const { bold = false, italic = false, color = INK.black, font = "times" } = opts;
    const style = bold && italic ? "bolditalic" : bold ? "bold" : italic ? "italic" : "normal";
    this.doc.setFont(font, style);
    this.doc.setFontSize(size);
    this.doc.setTextColor(color);
    this.doc.text(asciiSafe(text), PAGE_W / 2, this.y, { align: "center" });
    this.y += size * 1.4;
  }

  label(text: string) {
    this.ensureRoom(20);
    this.y += 4;
    this.doc.setFont("helvetica", "normal");
    this.doc.setFontSize(7.5);
    this.doc.setTextColor(INK.muted);
    this.doc.text(asciiSafe(text).toUpperCase(), MARGIN, this.y);
    this.y += 14;
  }

  paragraph(
    text: string,
    opts: {
      size?: number;
      color?: string;
      bold?: boolean;
      italic?: boolean;
      indent?: number;
      font?: "times" | "helvetica";
      leading?: number;
    } = {}
  ) {
    const {
      size = 10.5,
      color = INK.body,
      bold = false,
      italic = false,
      indent = 0,
      font = "times",
      leading = 1.55,
    } = opts;
    const style = bold && italic ? "bolditalic" : bold ? "bold" : italic ? "italic" : "normal";
    this.doc.setFont(font, style);
    this.doc.setFontSize(size);
    this.doc.setTextColor(color);
    const lines = this.doc.splitTextToSize(asciiSafe(text), CONTENT_W - indent) as string[];
    const lh = size * leading;
    for (const line of lines) {
      this.ensureRoom(lh + 2);
      this.doc.text(line, MARGIN + indent, this.y);
      this.y += lh;
    }
  }

  section(title: string) {
    const roman =
      ["I", "II", "III", "IV", "V", "VI"][this.sectionIndex] ?? String(this.sectionIndex + 1);
    this.sectionIndex += 1;
    this.ensureRoom(40);
    this.y += 6;

    const box = 16;
    this.doc.setFillColor(INK.black);
    this.doc.rect(MARGIN, this.y - 11, box, box, "F");
    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(8);
    this.doc.setTextColor(INK.white);
    this.doc.text(roman, MARGIN + box / 2, this.y - 0.5, { align: "center" });

    this.doc.setFont("times", "bold");
    this.doc.setFontSize(12);
    this.doc.setTextColor(INK.black);
    const titleX = MARGIN + box + 8;
    const titleText = asciiSafe(title).toUpperCase();
    this.doc.text(titleText, titleX, this.y);

    const tw = this.doc.getTextWidth(titleText);
    this.doc.setDrawColor(INK.black);
    this.doc.setLineWidth(0.45);
    const ruleStart = titleX + tw + 8;
    if (ruleStart < PAGE_W - MARGIN - 4) {
      this.doc.line(ruleStart, this.y - 3, PAGE_W - MARGIN, this.y - 3);
    }
    this.y += 22;
  }

  metaGrid(cells: Array<{ label: string; value: string }>) {
    const cols = 3;
    const rows = Math.ceil(cells.length / cols);
    const gap = 8;
    const cellW = (CONTENT_W - gap * (cols - 1)) / cols;
    const cellH = 42;
    this.ensureRoom(rows * (cellH + gap) + 8);

    cells.forEach((cell, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);
      const x = MARGIN + col * (cellW + gap);
      const y = this.y + row * (cellH + gap);

      this.doc.setFillColor(INK.box);
      this.doc.setDrawColor(INK.boxBorder);
      this.doc.setLineWidth(0.35);
      this.doc.roundedRect(x, y, cellW, cellH, 2, 2, "FD");

      this.doc.setFont("helvetica", "bold");
      this.doc.setFontSize(6.5);
      this.doc.setTextColor(INK.muted);
      this.doc.text(asciiSafe(cell.label).toUpperCase(), x + 8, y + 14);

      this.doc.setFont("times", "bold");
      this.doc.setFontSize(9);
      this.doc.setTextColor(INK.black);
      const lines = this.doc.splitTextToSize(asciiSafe(cell.value), cellW - 16) as string[];
      this.doc.text(lines[0] ?? "-", x + 8, y + 29);
    });
    this.y += rows * (cellH + gap) + 18;
  }

  issueLine(heading: string, body: string, citation?: string) {
    this.ensureRoom(36);
    this.doc.setFont("times", "bold");
    this.doc.setFontSize(10);
    this.doc.setTextColor(INK.black);
    const bullet = "-  ";
    this.doc.text(bullet, MARGIN, this.y);

    const head = `${asciiSafe(heading)} `;
    this.doc.text(head, MARGIN + 10, this.y);
    const headW = this.doc.getTextWidth(head);

    this.doc.setFont("times", "normal");
    const wrapped = this.doc.splitTextToSize(asciiSafe(body), CONTENT_W - 10 - headW) as string[];
    this.doc.text(wrapped[0] ?? "", MARGIN + 10 + headW, this.y);
    this.y += 14;
    for (let i = 1; i < wrapped.length; i++) {
      this.ensureRoom(14);
      this.doc.text(wrapped[i], MARGIN + 10, this.y);
      this.y += 14;
    }
    if (citation) {
      this.doc.setFont("times", "italic");
      this.doc.setFontSize(9);
      this.doc.setTextColor(INK.muted);
      this.doc.text(`- ${asciiSafe(citation)}`, MARGIN + 14, this.y);
      this.y += 16;
    } else {
      this.y += 6;
    }
  }

  scoreBarRow(label: string, weight: string, pVal: number, dVal: number) {
    this.ensureRoom(32);
    this.doc.setFont("helvetica", "normal");
    this.doc.setFontSize(8);
    this.doc.setTextColor(INK.muted);
    this.doc.text(`${asciiSafe(label)}  (weight ${weight})`, MARGIN + 10, this.y);
    this.y += 10;

    const barW = (CONTENT_W - 48) / 2;
    const barH = 7;
    const gap = 20;
    const leftX = MARGIN + 10;
    const rightX = leftX + barW + gap;

    this.doc.setFillColor(INK.box);
    this.doc.roundedRect(leftX, this.y, barW, barH, 1.5, 1.5, "F");
    this.doc.roundedRect(rightX, this.y, barW, barH, 1.5, 1.5, "F");

    this.doc.setFillColor(INK.prosecution);
    this.doc.roundedRect(leftX, this.y, Math.max(2, (barW * pVal) / 100), barH, 1.5, 1.5, "F");
    this.doc.setFillColor(INK.defence);
    this.doc.roundedRect(rightX, this.y, Math.max(2, (barW * dVal) / 100), barH, 1.5, 1.5, "F");

    this.y += barH + 10;
    this.doc.setFont("helvetica", "normal");
    this.doc.setFontSize(7);
    this.doc.setTextColor(INK.faint);
    this.doc.text(`P ${Math.round(pVal)}%`, leftX, this.y);
    this.doc.text(`D ${Math.round(dVal)}%`, rightX + barW, this.y, { align: "right" });
    this.y += 14;
  }

  finalize(totalPages: number) {
    for (let page = 1; page <= totalPages; page++) {
      this.doc.setPage(page);
      this.drawPageFrame();

      this.doc.setDrawColor(INK.boxBorder);
      this.doc.setLineWidth(0.4);
      this.doc.line(MARGIN, FOOTER_LINE_Y, PAGE_W - MARGIN, FOOTER_LINE_Y);

      this.doc.setFont("helvetica", "normal");
      this.doc.setFontSize(6.5);
      this.doc.setTextColor(INK.muted);
      this.doc.text(this.filing, MARGIN, FOOTER_TEXT_Y);
      this.doc.text(
        "CivicSync V4 - Judicial Feasibility & Research Brief",
        PAGE_W / 2,
        FOOTER_TEXT_Y,
        { align: "center" }
      );
      this.doc.text(`Page ${page} of ${totalPages}`, PAGE_W - MARGIN, FOOTER_TEXT_Y, {
        align: "right",
      });
    }
  }
}

async function loadBrandLogoDataUrl(): Promise<string | null> {
  try {
    const response = await fetch("/civicsync_icon.png");
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function generateTrialReport(payload: TrialReportPayload): Promise<void> {
  const b = new BriefBuilder();
  const { doc } = b;
  const logoDataUrl = await loadBrandLogoDataUrl();

  const generatedAt = new Date().toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  const filing = filingReference();
  b.filing = filing;
  const session = sessionId();
  const domain = payload.classification?.domain
    ? titleCaseDomain(payload.classification.domain)
    : payload.mode === "courtroom"
      ? "General"
      : "Policy";
  const confidence = payload.classification
    ? `${Math.round(payload.classification.confidence * 100)}%`
    : "-";
  const engine =
    payload.mode === "courtroom"
      ? "haiku (primary) / sonnet fallback"
      : "haiku (primary) / sonnet fallback";
  const subtitle =
    payload.mode === "courtroom"
      ? "Precedent-Aware Adversarial Simulation - Grounded Research Brief"
      : "Multi-Persona Policy Deliberation - Grounded Research Brief";

  /* ═══════════════ PAGE 1: Cover + Factual Background only ═══════════════ */
  b.y = MARGIN + 6;

  if (logoDataUrl) {
    const logoW = 44;
    const logoH = 44;
    doc.addImage(logoDataUrl, "PNG", (PAGE_W - logoW) / 2, b.y, logoW, logoH);
    b.y += logoH + 12;
  }

  b.centered("GOVERNMENT & CIVIC TECHNOLOGY - CONFIDENTIAL WORKING PAPER", 7.5, {
    font: "helvetica",
    color: INK.muted,
  });
  b.y += 8;
  b.centered("CIVICSYNC - JUDICIAL FEASIBILITY & RESEARCH BRIEF", 15, {
    bold: true,
    font: "times",
  });
  b.y += 2;
  b.centered(subtitle, 9.5, { italic: true, font: "times", color: INK.body });
  b.y += 6;
  b.rule(1.4);

  b.metaGrid([
    { label: "Generated", value: generatedAt },
    { label: "Case Category", value: domain },
    { label: "Filing Reference", value: filing },
    { label: "Session", value: session },
    { label: "Adjudication Engine", value: engine },
    { label: "Confidence", value: confidence },
  ]);

  b.section("Factual Background");

  if (payload.classification?.summary) {
    b.label("Case brief (generated)");
    b.paragraph(payload.classification.summary);
    b.y += 8;
  }

  b.label("As submitted by the petitioner");
  b.paragraph(payload.brief?.trim() || "No factual narrative was recorded for this session.");
  b.y += 8;

  if (payload.classification) {
    b.label("Issues for determination");
    const { coreActs: acts, sections } = payload.classification;

    if (sections.length > 0) {
      sections.forEach((section, i) => {
        b.issueLine(
          `${section}:`,
          "Whether the facts as pleaded attract liability or entitlement under the cited provision, and what relief, if any, follows.",
          acts[i] ?? acts[0]
        );
      });
    } else if (acts.length > 0) {
      acts.forEach((act) => {
        b.issueLine(
          "Statutory applicability:",
          `Whether the pleaded facts fall within the operative scope of ${act}.`,
          act
        );
      });
    } else {
      b.paragraph(
        "No discrete statutory issues were extracted. The adjudication proceeds on the narrative as submitted.",
        { italic: true, color: INK.muted, size: 10 }
      );
    }

    const instruments = [
      ...payload.classification.coreActs,
      ...payload.classification.sections,
      ...payload.classification.keywords,
    ].filter(Boolean);

    if (instruments.length > 0) {
      b.y += 10;
      b.ensureRoom(28);
      b.doc.setFont("helvetica", "bold");
      b.doc.setFontSize(8);
      b.doc.setTextColor(INK.black);
      const prefix = "Governing instruments: ";
      b.doc.text(prefix, MARGIN, b.y);
      const pw = b.doc.getTextWidth(prefix);
      b.doc.setFont("helvetica", "normal");
      b.doc.setTextColor(INK.muted);
      const instrumentText = asciiSafe(instruments.join("  |  "));
      const lines = b.doc.splitTextToSize(instrumentText, CONTENT_W - pw) as string[];
      b.doc.text(lines[0] ?? "", MARGIN + pw, b.y);
      b.y += 12;
      for (let i = 1; i < lines.length; i++) {
        b.ensureRoom(12);
        b.doc.text(lines[i], MARGIN, b.y);
        b.y += 12;
      }
    }
  }

  /* ═══════════════ PAGE 2+: Grounded Legal Authorities ═══════════════ */
  b.newTopicPage();
  b.section("Grounded Legal Authorities");

  b.doc.setFont("helvetica", "italic");
  b.doc.setFontSize(8.5);
  b.doc.setTextColor(INK.muted);
  const dockMeta = payload.precedents.length
    ? `Retrieved live via the Indian Kanoon API - ${payload.precedents.filter((p) => p.kind === "statute").length} statute/section doc(s), ${payload.precedents.filter((p) => p.kind !== "statute").length} judgment(s).`
    : "No live statutes or precedents docked - zero-hallucination protocol enforced.";
  b.doc.text(dockMeta, MARGIN, b.y);
  b.y += 12;
  b.thinRule();

  if (payload.precedents.length === 0) {
    b.paragraph(
      "No live Acts, sections, or precedents were docked in this session. Consistent with the zero-hallucination protocol, no statutory text or case law has been inferred, reconstructed, or cited from model memory.",
      { italic: true, color: INK.muted }
    );
  } else {
    payload.precedents.forEach((p: KanoonJudgment, index: number) => {
      b.ensureRoom(78);

      const kindTag = p.kind === "statute" ? "STATUTE" : "JUDGMENT";
      b.doc.setFont("times", "bold");
      b.doc.setFontSize(11);
      b.doc.setTextColor(INK.black);
      const title = asciiSafe(`${index + 1}.  [${kindTag}]  ${p.title}`);
      const tidLabel = `#${p.tid}`;
      b.doc.setFont("helvetica", "normal");
      b.doc.setFontSize(8);
      const tidW = b.doc.getTextWidth(tidLabel);
      b.doc.setFont("times", "bold");
      b.doc.setFontSize(11);
      const titleLines = b.doc.splitTextToSize(title, CONTENT_W - tidW - 14) as string[];
      b.doc.text(titleLines[0], MARGIN, b.y);
      b.doc.setFont("helvetica", "normal");
      b.doc.setFontSize(8);
      b.doc.setTextColor(INK.muted);
      b.doc.text(tidLabel, PAGE_W - MARGIN, b.y, { align: "right" });
      b.y += 13;
      for (let i = 1; i < titleLines.length; i++) {
        b.doc.setFont("times", "bold");
        b.doc.setFontSize(11);
        b.doc.setTextColor(INK.black);
        b.doc.text(titleLines[i], MARGIN, b.y);
        b.y += 13;
      }

      b.y += 2;
      b.doc.setFont("helvetica", "normal");
      b.doc.setFontSize(8);
      b.doc.setTextColor(INK.muted);
      b.doc.text(
        asciiSafe(
          `Court: ${p.court || "-"}    Hierarchy: ${courtHierarchy(p.court)}    Weight: ${courtWeight(p.court)}`
        ),
        MARGIN,
        b.y
      );
      b.y += 13;

      if (p.snippet) {
        b.paragraph(p.snippet.slice(0, 380), {
          size: 9.5,
          font: "times",
          color: INK.body,
          leading: 1.5,
        });
      }

      b.y += 4;
      b.ensureRoom(14);
      b.doc.setFont("helvetica", "normal");
      b.doc.setFontSize(7.5);
      b.doc.setTextColor(INK.faint);
      const status = payload.grounded
        ? "[VERIFIED] cited and grounded"
        : "[RETRIEVED] live Indian Kanoon";
      b.doc.text(status, MARGIN, b.y);
      if (p.url) {
        b.doc.text(asciiSafe(p.url), PAGE_W - MARGIN, b.y, { align: "right" });
      }
      b.y += 12;
      b.thinRule();
    });
  }

  /* ═══════════════ NEXT PAGE: Transcript / Personas ═══════════════ */
  if (payload.transcript.length > 0) {
    b.newTopicPage();
    b.section("Courtroom Deliberation Transcript");
    b.paragraph(
      "The following submissions were generated by adversarial AI counsel and grounded against the precedent dock above.",
      { size: 9.5, italic: true, color: INK.muted, font: "helvetica" }
    );
    b.y += 10;

    for (const turn of payload.transcript) {
      const accent = turn.side === "sideB" ? INK.defence : INK.prosecution;
      const roleLabel = asciiSafe(turn.personaLabel).toUpperCase();

      b.ensureRoom(56);
      const blockStart = b.y - 2;

      b.doc.setFont("helvetica", "bold");
      b.doc.setFontSize(8.5);
      b.doc.setTextColor(accent);
      b.doc.text(roleLabel, MARGIN + 10, b.y);
      const roleW = b.doc.getTextWidth(roleLabel);
      b.doc.setFont("helvetica", "normal");
      b.doc.setTextColor(INK.muted);
      b.doc.text("  -  AI Counsel", MARGIN + 10 + roleW, b.y);
      b.doc.setFontSize(7.5);
      b.doc.text(`Round ${turn.round}`, PAGE_W - MARGIN, b.y, { align: "right" });
      b.y += 14;

      const body = humanizeCitations(turn.content);
      b.doc.setFont("times", "normal");
      b.doc.setFontSize(10);
      b.doc.setTextColor(INK.body);
      const bodyLines = b.doc.splitTextToSize(body, CONTENT_W - 16) as string[];
      for (const line of bodyLines) {
        b.ensureRoom(14);
        b.doc.text(line, MARGIN + 10, b.y);
        b.y += 13.5;
      }

      const tags = extractCitationTags(turn.content, turn.citations);
      if (tags.length) {
        b.y += 6;
        b.ensureRoom(16);
        b.doc.setFont("helvetica", "normal");
        b.doc.setFontSize(7);
        b.doc.setTextColor(INK.muted);
        let tx = MARGIN + 10;
        for (const tag of tags.slice(0, 4)) {
          const label = asciiSafe(tag);
          const tw = b.doc.getTextWidth(label) + 12;
          if (tx + tw > PAGE_W - MARGIN) break;
          b.doc.setFillColor(INK.box);
          b.doc.roundedRect(tx, b.y - 8, tw, 12, 2, 2, "F");
          b.doc.text(label, tx + 6, b.y);
          tx += tw + 6;
        }
        b.y += 12;
      }

      if (turn.hasUngroundedCitations) {
        b.paragraph(
          "Note: One or more citations in this submission failed dock validation.",
          { size: 8, italic: true, color: INK.muted, font: "helvetica", indent: 10 }
        );
      }

      const blockEnd = b.y;
      b.doc.setDrawColor(accent);
      b.doc.setLineWidth(1.8);
      b.doc.line(MARGIN, blockStart, MARGIN, blockEnd);

      b.y += 12;
      b.thinRule();
    }
  }

  if (payload.personaBriefs.length > 0) {
    b.newTopicPage();
    b.section("Parallel Persona Briefs");
    b.paragraph(
      "Stakeholder perspectives evaluated in parallel and retained only where citations resolve against the precedent dock.",
      { size: 9.5, italic: true, color: INK.muted, font: "helvetica" }
    );
    b.y += 10;

    for (const brief of payload.personaBriefs as PersonaBrief[]) {
      b.ensureRoom(40);
      b.doc.setFont("helvetica", "bold");
      b.doc.setFontSize(9);
      b.doc.setTextColor(INK.muted);
      b.doc.text(asciiSafe(brief.personaLabel).toUpperCase(), MARGIN, b.y);
      b.y += 14;
      b.paragraph(humanizeCitations(brief.content));
      b.y += 10;
      b.thinRule();
    }
  }

  /* ═══════════════ NEXT PAGE: Verdict / Synthesis ═══════════════ */
  if (payload.scorecards.length > 0) {
    b.newTopicPage();
    b.section("Final Jury Verdict & Analytical Feasibility");

    const latest = payload.scorecards[payload.scorecards.length - 1] as JudgeScorecard;
    const total = Math.max(1, latest.sideA.composite + latest.sideB.composite);
    const pPct = Math.round((latest.sideA.composite / total) * 100);
    const dPct = Math.round((latest.sideB.composite / total) * 100);

    const panelH = 190;
    b.ensureRoom(panelH + 24);
    const panelY = b.y;
    b.doc.setDrawColor(INK.boxBorder);
    b.doc.setLineWidth(0.6);
    b.doc.setFillColor(INK.white);
    b.doc.roundedRect(MARGIN, panelY, CONTENT_W, panelH, 4, 4, "FD");

    let py = panelY + 16;
    b.doc.setFont("helvetica", "normal");
    b.doc.setFontSize(7.5);
    b.doc.setTextColor(INK.muted);
    b.doc.text("JURY PROPENSITY SCORE (S_JURY)", MARGIN + 14, py);
    py += 15;

    b.doc.setFont("helvetica", "bold");
    b.doc.setFontSize(12);
    b.doc.setTextColor(INK.black);
    b.doc.text(asciiSafe(latest.leaning), MARGIN + 14, py);
    py += 20;

    b.doc.setFont("helvetica", "bold");
    b.doc.setFontSize(15);
    b.doc.setTextColor(INK.prosecution);
    b.doc.text(`${pPct}%  ${asciiSafe(latest.sideALabel)}`, MARGIN + 14, py);
    b.doc.setFontSize(10);
    b.doc.setTextColor(INK.faint);
    b.doc.text("VS", PAGE_W / 2, py, { align: "center" });
    b.doc.setFontSize(15);
    b.doc.setTextColor(INK.defence);
    b.doc.text(`${dPct}%  ${asciiSafe(latest.sideBLabel)}`, PAGE_W - MARGIN - 14, py, {
      align: "right",
    });
    py += 18;

    b.y = py;
    b.scoreBarRow("Statutory Compliance", "40%", latest.sideA.statute, latest.sideB.statute);
    b.scoreBarRow(
      "Precedent Binding Strength",
      "40%",
      latest.sideA.precedent,
      latest.sideB.precedent
    );
    b.scoreBarRow("Evidentiary Grounding", "20%", latest.sideA.factual, latest.sideB.factual);
    b.y = Math.max(b.y, panelY + panelH) + 16;

    b.label("Bench rationale");
    const rationale = [
      latest.sideA.reasoning,
      latest.sideB.reasoning,
      `Composite formula: S = 0.4*P(statute) + 0.4*P(precedent) + 0.2*P(factual). Round ${latest.round} leaning: ${latest.leaning}.`,
      latest.integrity === "clean"
        ? "Citation integrity: No unsupported citations detected this round."
        : `Citation integrity warning: ${latest.unsupportedCitations.join("; ")}.`,
    ].join(" ");
    b.paragraph(rationale, { italic: true, size: 10 });
    b.y += 8;

    if (payload.scorecards.length > 1) {
      b.label("Round trajectory");
      for (const card of payload.scorecards) {
        b.paragraph(
          `Round ${card.round}: ${card.leaning} - ${card.sideALabel} ${card.sideA.composite} / ${card.sideBLabel} ${card.sideB.composite}`,
          { size: 9.5, font: "helvetica" }
        );
      }
    }
  }

  if (payload.synthesis) {
    b.newTopicPage();
    b.section("Master Synthesis");
    b.paragraph(
      "Cross-verified overview. Claims without validated citations were excluded by the synthesizer.",
      { size: 9.5, italic: true, color: INK.muted, font: "helvetica" }
    );
    b.y += 10;

    for (const block of payload.synthesis.split(/\n+/).filter((l) => l.trim())) {
      const trimmed = block.trim();
      const isHeading = /^(CONSENSUS|TENSIONS|RECOMMENDATIONS)\b/i.test(trimmed);
      if (isHeading) b.y += 6;
      b.paragraph(humanizeCitations(trimmed), {
        bold: isHeading,
        size: isHeading ? 11 : 10.5,
      });
      b.y += 4;
    }
  }

  b.finalize(doc.getNumberOfPages());
  doc.save(`CivicSync_Trial_Report_${filing}.pdf`);
}
