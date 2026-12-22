import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GatewayError, streamMessage, streamResponse } from "@/lib/ai-gateway.server";
import { identifyPhoto } from "@/lib/identification.server";
import { lighterValuation } from "@/lib/valuation.server";
import { inspectionPhoto } from "@/lib/inspection-photo.server";

const fetchMock = vi.fn();
const sse = (events: unknown[], chunkSize = 7) => {
  const bytes = new TextEncoder().encode(
    events.map((e) => `event: x\r\ndata: ${JSON.stringify(e)}\r\n\r\n`).join("") +
      "data: [DONE]\n\n",
  );
  return new Response(
    new ReadableStream({
      start(c) {
        for (let i = 0; i < bytes.length; i += chunkSize) c.enqueue(bytes.slice(i, i + chunkSize));
        c.close();
      },
    }),
  );
};
const failure = (status: number) =>
  new Response(JSON.stringify({ error: { type: "test_error", message: "provider detail" } }), {
    status,
  });
const collect = async (events: AsyncIterable<unknown>) => {
  const all = [];
  for await (const e of events) all.push(e);
  return all;
};

describe("AI gateway with our own key", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("AI_GATEWAY_API_KEY", "test-key");
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    fetchMock.mockReset();
  });

  it("sends a scan to Vercel with our key and joins text split across network chunks", async () => {
    fetchMock.mockResolvedValue(
      sse([
        { type: "response.output_text.delta", delta: '{"player":"José ' },
        { type: "response.output_text.delta", delta: 'Ramírez"}' },
        { type: "response.completed" },
      ]),
    );
    expect(await identifyPhoto([{ type: "input_text", text: "hi" }])).toBe(
      '{"player":"José Ramírez"}',
    );
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("https://ai-gateway.vercel.sh/v1/responses");
    expect(init.headers.authorization).toBe("Bearer test-key");
    expect(JSON.parse(init.body)).toMatchObject({ model: "openai/gpt-6-astra", stream: true });
  });

  it("uses the Messages endpoint for Claude", async () => {
    fetchMock.mockResolvedValue(sse([{ type: "message_stop" }]));
    expect(await collect(await streamMessage({ model: "anthropic/claude-sonnet-5.5" }))).toEqual([
      { type: "message_stop" },
    ]);
    expect(fetchMock.mock.calls[0]![0]).toBe("https://ai-gateway.vercel.sh/v1/messages");
    expect(fetchMock.mock.calls[0]![1].headers["anthropic-version"]).toBe("2023-06-01");
  });

  it("makes no request when the key is missing", async () => {
    vi.stubEnv("AI_GATEWAY_API_KEY", "");
    await expect(streamResponse({})).rejects.toMatchObject({ code: "missing_api_key" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    [429, "Too many requests"],
    [402, "AI credits are used up"],
    [401, "AI estimate failed"],
  ])("turns a %i into a friendly message", async (status, message) => {
    fetchMock.mockResolvedValue(failure(status));
    await expect(lighterValuation({})).rejects.toThrow(message);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("rejects when the provider fails mid-stream", async () => {
    fetchMock.mockResolvedValue(
      sse([
        { type: "content_block_delta" },
        { type: "error", error: { type: "overloaded_error", message: "busy" } },
      ]),
    );
    await expect(collect(await streamMessage({}))).rejects.toBeInstanceOf(GatewayError);
  });

  it("inlines a saved photo for inspection, and refuses redirects and other file types", async () => {
    const bytes = new Uint8Array(100_000).map((_, i) => i % 256);
    fetchMock.mockResolvedValueOnce(
      new Response(bytes, { headers: { "content-type": "image/jpeg" } }),
    );
    const photo = await inspectionPhoto("https://photos.test/a.jpg");
    expect(photo.source.media_type).toBe("image/jpeg");
    expect(photo.source.data).toBe(Buffer.from(bytes).toString("base64"));
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 302 }));
    await expect(inspectionPhoto("https://photos.test/a.jpg")).rejects.toThrow("Couldn't load");
    fetchMock.mockResolvedValueOnce(
      new Response("x", { headers: { "content-type": "text/html" } }),
    );
    await expect(inspectionPhoto("https://photos.test/a.jpg")).rejects.toThrow(
      "can't be inspected",
    );
  });
});
