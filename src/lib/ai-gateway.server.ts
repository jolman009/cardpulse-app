// Server-only client for Vercel AI Gateway, billed to our own AI_GATEWAY_API_KEY.
const BASE_URL = "https://ai-gateway.vercel.sh/v1";

export class GatewayError extends Error {
  constructor(
    message: string,
    readonly httpStatus: number | null,
    readonly code: string | null = null,
    readonly requestId: string | null = null,
  ) {
    super(message);
    this.name = "GatewayError";
  }
}

export type GatewayEvent = {
  type?: string;
  delta?: unknown;
  error?: { type?: string; message?: string };
};

/** OpenAI Responses format; used for photo identification and text-only valuation. */
export const streamResponse = (body: Record<string, unknown>) => stream("/responses", body);

/** Anthropic Messages format; used for pre-grade inspection. */
export const streamMessage = (body: Record<string, unknown>) =>
  stream("/messages", body, { "anthropic-version": "2023-06-01" });

async function stream(
  path: string,
  body: Record<string, unknown>,
  headers: Record<string, string> = {},
) {
  const key = process.env["AI_GATEWAY_API_KEY"];
  if (!key) throw new GatewayError("AI_GATEWAY_API_KEY is not set", null, "missing_api_key");

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json", ...headers },
      body: JSON.stringify({ ...body, stream: true }),
    });
  } catch {
    throw new GatewayError("AI gateway could not be reached", null, "network_error");
  }
  const requestId = response.headers.get("x-vercel-id");
  if (!response.ok || !response.body) {
    const detail = (await response.json().catch(() => null)) as GatewayEvent | null;
    throw new GatewayError(
      detail?.error?.message ?? "AI gateway request failed",
      response.status,
      detail?.error?.type ?? null,
      requestId,
    );
  }
  return readEvents(response.body, requestId);
}

/** Reads server-sent events. A failure reported mid-stream is thrown, so partial output is never used. */
async function* readEvents(
  body: ReadableStream<Uint8Array>,
  requestId: string | null,
): AsyncGenerator<GatewayEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      buffer += done ? decoder.decode() + "\n" : decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (!data || data === "[DONE]") continue;
        const event = JSON.parse(data) as GatewayEvent;
        if (
          event.type === "error" ||
          event.type === "response.failed" ||
          (!event.type && event.error)
        ) {
          throw new GatewayError(
            event.error?.message ?? "AI request failed mid-stream",
            null,
            event.error?.type ?? event.type ?? null,
            requestId,
          );
        }
        yield event;
      }
      if (done) return;
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
}
