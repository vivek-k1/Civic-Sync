/**
 * CivicSync V4 — Dual-Engine Anthropic client (SERVER ONLY).
 *
 * Preference order:
 *   1. Haiku  — primary (speed + cost)
 *   2. Sonnet — backup if Haiku fails (overload, rate-limit, unavailable)
 *
 * Zero-knowledge security: never imported into the client bundle.
 */
import Anthropic from "@anthropic-ai/sdk";

if (typeof window !== "undefined") {
  throw new Error(
    "SECURITY VIOLATION: src/lib/anthropic.ts was imported into a client bundle."
  );
}

/** Preferred engine — classification, scoring, arguments, synthesis, rights. */
export const HAIKU = "claude-haiku-4-5-20251001";
/** Backup engine — used only when Haiku fails. */
export const SONNET = "claude-sonnet-5";

/** @deprecated Use HAIKU — kept as alias for older imports. */
export const PRIMARY = HAIKU;
/** @deprecated Use SONNET — kept as alias for older imports. */
export const BACKUP = SONNET;

let _client: Anthropic | null = null;

export function getAnthropic(): Anthropic {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error(
      "ANTHROPIC_API_KEY is not configured. Add it to .env.local (see .env.example)."
    );
  }
  if (!_client) {
    _client = new Anthropic({ apiKey });
  }
  return _client;
}

function shouldFallbackToSonnet(error: unknown): boolean {
  if (!error || typeof error !== "object") return true;
  const err = error as {
    status?: number;
    statusCode?: number;
    code?: string;
    error?: { type?: string };
    message?: string;
  };
  const status = err.status ?? err.statusCode;
  const type = err.error?.type ?? err.code ?? "";
  const message = (err.message ?? "").toLowerCase();

  // Retryable / model-availability failures → try Sonnet
  if (status === 404 || status === 429 || status === 500 || status === 502 || status === 503 || status === 529) {
    return true;
  }
  if (
    type === "overloaded_error" ||
    type === "api_error" ||
    type === "rate_limit_error" ||
    type === "not_found_error"
  ) {
    return true;
  }
  if (
    message.includes("overloaded") ||
    message.includes("rate limit") ||
    message.includes("not found") ||
    message.includes("model")
  ) {
    return true;
  }
  return false;
}

type CreateParams = Omit<Anthropic.MessageCreateParamsNonStreaming, "model"> & {
  /** Override preferred model (still falls back to the other engine). */
  model?: string;
};

/**
 * Create a message with Haiku preferred, Sonnet as automatic backup.
 */
export async function createMessage(params: CreateParams): Promise<Anthropic.Message> {
  const client = getAnthropic();
  const preferred = params.model ?? HAIKU;
  const backup = preferred === HAIKU ? SONNET : HAIKU;
  const { model: _ignored, ...rest } = params;

  try {
    return await client.messages.create({ ...rest, model: preferred });
  } catch (error) {
    if (!shouldFallbackToSonnet(error)) throw error;
    console.warn(
      `[CivicSync] ${preferred} failed — falling back to ${backup}:`,
      error instanceof Error ? error.message : error
    );
    return await client.messages.create({ ...rest, model: backup });
  }
}

type StreamParams = Omit<Anthropic.MessageCreateParamsStreaming, "model" | "stream"> & {
  model?: string;
};

/**
 * Stream a message with Haiku preferred, Sonnet as automatic backup.
 * Fallback triggers if the stream errors before completion.
 */
export async function streamMessage(
  params: StreamParams,
  onDelta: (delta: string) => void
): Promise<string> {
  const client = getAnthropic();
  const preferred = params.model ?? HAIKU;
  const backup = preferred === HAIKU ? SONNET : HAIKU;
  const { model: _ignored, ...rest } = params;

  const run = async (model: string): Promise<string> => {
    const stream = client.messages.stream({ ...rest, model });
    stream.on("text", (delta) => onDelta(delta));
    const final = await stream.finalMessage();
    return final.content
      .filter((block): block is Anthropic.TextBlock => block.type === "text")
      .map((block) => block.text)
      .join("");
  };

  try {
    return await run(preferred);
  } catch (error) {
    if (!shouldFallbackToSonnet(error)) throw error;
    console.warn(
      `[CivicSync] ${preferred} stream failed — falling back to ${backup}:`,
      error instanceof Error ? error.message : error
    );
    return await run(backup);
  }
}

/**
 * Extract the first well-formed JSON object/array from a model response.
 * Tolerates markdown fences and leading prose without ever inventing content.
 */
export function tryExtractJson<T>(raw: string): T | null {
  try {
    return extractJson<T>(raw);
  } catch {
    return null;
  }
}

export function extractJson<T>(raw: string): T {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenced ? fenced[1] : raw;

  const start = candidate.search(/[{[]/);
  if (start === -1) {
    throw new Error("Model response contained no JSON payload.");
  }

  const open = candidate[start];
  const close = open === "{" ? "}" : "]";
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < candidate.length; i++) {
    const ch = candidate[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) {
        return JSON.parse(candidate.slice(start, i + 1)) as T;
      }
    }
  }
  throw new Error("Model response contained truncated JSON.");
}

/** Collapse a Messages API response into plain text. */
export function textOf(message: Anthropic.Message): string {
  return message.content
    .filter((block): block is Anthropic.TextBlock => block.type === "text")
    .map((block) => block.text)
    .join("\n");
}
