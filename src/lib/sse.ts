/**
 * CivicSync V4 — SSE-over-fetch client.
 *
 * EventSource cannot POST a JSON body, so the workspace streams deliberation
 * events through fetch + ReadableStream, parsing the text/event-stream wire
 * format incrementally. Runs entirely client-side.
 */
import type { DeliberateEvent } from "@/lib/types";

export interface SSEHandlers {
  onEvent: (event: DeliberateEvent) => void;
  onError?: (error: Error) => void;
  signal?: AbortSignal;
}

export async function streamDeliberation(
  url: string,
  body: unknown,
  handlers: SSEHandlers
): Promise<void> {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: handlers.signal,
    });

    if (!response.ok || !response.body) {
      const detail = await response.text().catch(() => "");
      throw new Error(detail || `Stream request failed with HTTP ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    // eslint-disable-next-line no-constant-condition
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      // SSE frames are separated by a blank line.
      let frameEnd = buffer.indexOf("\n\n");
      while (frameEnd !== -1) {
        const frame = buffer.slice(0, frameEnd);
        buffer = buffer.slice(frameEnd + 2);

        const dataLines = frame
          .split("\n")
          .filter((line) => line.startsWith("data:"))
          .map((line) => line.slice(5).trim());

        if (dataLines.length > 0) {
          const payload = dataLines.join("");
          try {
            const event = JSON.parse(payload) as DeliberateEvent;
            handlers.onEvent(event);
          } catch {
            // Malformed frame — skip rather than corrupt the timeline.
          }
        }
        frameEnd = buffer.indexOf("\n\n");
      }
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return;
    handlers.onError?.(error instanceof Error ? error : new Error("Stream failed"));
  }
}
