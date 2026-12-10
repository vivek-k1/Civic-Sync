import type { CitizenRight, ForumCard, RightsStep } from "@/lib/types";

function ensurePeriod(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return "";
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function conjunction(items: string[]): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

function shortTitle(title: string): string {
  return title.replace(/\s*\([^)]*\)\s*$/, "").trim();
}

function isQuestionRestatement(situation: string): boolean {
  return /\b(seeks?.{0,24}understand|seeks? to know|broad .{0,40}question|what are my rights)\b/i.test(
    situation
  );
}

export function composeRightsSummary(input: {
  summary?: string;
  situation: string;
  rights: CitizenRight[];
  steps: RightsStep[];
  forum?: ForumCard | null;
}): string {
  const model = (input.summary ?? "").replace(/\s+/g, " ").trim();
  if (model.length >= 60) return model.slice(0, 900);

  const names = input.rights.slice(0, 5).map((right) => shortTitle(right.title)).filter(Boolean);
  const bits: string[] = [];
  const situation = input.situation.trim();
  if (situation && !isQuestionRestatement(situation)) bits.push(ensurePeriod(situation));
  if (names.length === 1) bits.push(`The principal right in play is ${names[0]}.`);
  else if (names.length > 1) bits.push(`The principal rights in play are ${conjunction(names)}.`);
  if (input.forum?.primary) bits.push(`The usual forum is ${input.forum.primary}.`);
  const first = input.steps[0];
  if (first?.title) bits.push(`Start with this: ${ensurePeriod(first.title)}`);
  return bits.join(" ") || "A structured checklist follows from the facts you entered.";
}

export function looksLikeMarkdown(text: string): boolean {
  return /(?:^|\n)\s*(?:#{1,3}\s|[-*]\s+\S|\*\*[^*\n]{2,}\*\*|---+\s*$)/m.test(text);
}
