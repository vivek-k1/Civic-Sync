/**
 * Lightweight markdown → React for assistant bubbles.
 * Supports: headings, bold, italic, ordered/unordered lists, hr, paragraphs.
 * No HTML passthrough (safe for untrusted model text).
 */
import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";

function inlineFormat(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let i = 0;

  while ((match = re.exec(text)) !== null) {
    if (match.index > last) {
      nodes.push(
        <Fragment key={`${keyPrefix}-t-${i++}`}>{text.slice(last, match.index)}</Fragment>
      );
    }
    const raw = match[0];
    if (raw.startsWith("**")) {
      nodes.push(
        <strong key={`${keyPrefix}-b-${i++}`} className="font-semibold text-neutral-950">
          {raw.slice(2, -2)}
        </strong>
      );
    } else {
      nodes.push(
        <em key={`${keyPrefix}-i-${i++}`} className="italic text-slate-700">
          {raw.slice(1, -1)}
        </em>
      );
    }
    last = match.index + raw.length;
  }
  if (last < text.length) {
    nodes.push(<Fragment key={`${keyPrefix}-t-${i++}`}>{text.slice(last)}</Fragment>);
  }
  return nodes;
}

type Block =
  | { type: "h"; level: 1 | 2 | 3; text: string }
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "hr" }
  | { type: "callout"; text: string };

function parseBlocks(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    if (/^---+$/.test(trimmed)) {
      blocks.push({ type: "hr" });
      i++;
      continue;
    }

    const boldHeading = /^\*\*([^*]+)\*\*:?\s*$/.exec(trimmed);
    if (boldHeading && boldHeading[1].trim().length < 80) {
      blocks.push({
        type: "h",
        level: 2,
        text: boldHeading[1].trim().replace(/:$/, ""),
      });
      i++;
      continue;
    }

    const heading = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (heading) {
      blocks.push({
        type: "h",
        level: heading[1].length as 1 | 2 | 3,
        text: heading[2].trim(),
      });
      i++;
      continue;
    }

    if (/^→\s+/.test(trimmed) || /^>\s+/.test(trimmed)) {
      blocks.push({
        type: "callout",
        text: trimmed.replace(/^[→>]\s+/, ""),
      });
      i++;
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ""));
        i++;
      }
      blocks.push({ type: "ul", items });
      continue;
    }

    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+[.)]\s+/, ""));
        i++;
      }
      blocks.push({ type: "ol", items });
      continue;
    }

    const para: string[] = [trimmed];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^#{1,3}\s/.test(lines[i].trim()) &&
      !/^---+$/.test(lines[i].trim()) &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+[.)]\s+/.test(lines[i].trim()) &&
      !/^→\s+/.test(lines[i].trim()) &&
      !/^>\s+/.test(lines[i].trim())
    ) {
      para.push(lines[i].trim());
      i++;
    }
    blocks.push({ type: "p", text: para.join(" ") });
  }

  return blocks;
}

export function AssistantMarkdown({
  content,
  className,
}: {
  content: string;
  className?: string;
}) {
  const blocks = parseBlocks(content);

  return (
    <div className={cn("space-y-2.5 text-[13px] leading-relaxed text-neutral-800", className)}>
      {blocks.map((block, idx) => {
        const key = `b-${idx}`;
        switch (block.type) {
          case "h": {
            const Tag = block.level === 1 ? "h3" : block.level === 2 ? "h4" : "h5";
            return (
              <Tag
                key={key}
                className={cn(
                  "font-semibold tracking-tight text-neutral-950",
                  block.level === 1 && "text-[15px]",
                  block.level === 2 && "text-sm pt-0.5",
                  block.level === 3 && "text-xs uppercase tracking-wider text-slate-500"
                )}
              >
                {inlineFormat(block.text, key)}
              </Tag>
            );
          }
          case "p":
            return (
              <p key={key} className="text-[13px] text-neutral-700">
                {inlineFormat(block.text, key)}
              </p>
            );
          case "ul":
            return (
              <ul key={key} className="space-y-1.5 pl-0">
                {block.items.map((item, j) => (
                  <li key={`${key}-${j}`} className="flex gap-2 text-[13px]">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-lavender" />
                    <span className="min-w-0 flex-1">{inlineFormat(item, `${key}-${j}`)}</span>
                  </li>
                ))}
              </ul>
            );
          case "ol":
            return (
              <ol key={key} className="space-y-2">
                {block.items.map((item, j) => (
                  <li key={`${key}-${j}`} className="flex gap-2.5 text-[13px]">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-neutral-950 font-mono text-[10px] font-semibold text-white">
                      {j + 1}
                    </span>
                    <span className="min-w-0 flex-1 pt-0.5">{inlineFormat(item, `${key}-${j}`)}</span>
                  </li>
                ))}
              </ol>
            );
          case "hr":
            return <hr key={key} className="border-0 border-t border-slate-200/80" />;
          case "callout":
            return (
              <div
                key={key}
                className="rounded-xl border border-lavender/25 bg-lavender-soft/70 px-3 py-2 text-[12px] font-medium text-lavender-ink"
              >
                {inlineFormat(block.text, key)}
              </div>
            );
          default:
            return null;
        }
      })}
    </div>
  );
}
