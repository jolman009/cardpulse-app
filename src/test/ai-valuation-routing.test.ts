import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ valuation: vi.fn(), stream: vi.fn(), auth: { name: "required-auth" } }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: mocks.auth }));
vi.mock("@lovable.dev/ai-gateway", async (original) => ({ ...await original<typeof import("@lovable.dev/ai-gateway")>(), streamResponse: mocks.stream }));
vi.mock("@/lib/valuation.server", () => ({ lighterValuation: mocks.valuation }));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    let validate: (data: unknown) => unknown = (data) => data;
    const chain = {
      middleware: (items: unknown[]) => { expect(items).toEqual([mocks.auth]); return chain; },
      inputValidator: (validator: typeof validate) => { validate = validator; return chain; },
      handler: (handler: (args: { data: unknown }) => unknown) =>
        (args: { data: unknown }) => handler({ data: validate(args.data) }),
    };
    return chain;
  },
}));
import { estimateValue, identifyCard } from "@/lib/ai.functions";

describe("approved valuation model routing", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); });
  it("routes text-only estimates to Mini once without the photo gateway", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    mocks.valuation.mockResolvedValue({ estimated_value: 8, value_note: "Assumes near mint raw." });
    expect(await estimateValue({ data: { player: "Micah Parsons" } })).toEqual({ estimated_value: 8, value_note: "Assumes near mint raw." });
    expect(mocks.valuation).toHaveBeenCalledExactlyOnceWith({ player: "Micah Parsons" });
    expect(fetch).not.toHaveBeenCalled();
  });
  const reply = async function* () {
    yield { type: "response.output_text.delta", delta: '{"player":"Sample"}' };
    yield { type: "response.completed" };
  };
  it("preserves Astra for photo identification instead of using Mini", async () => {
    mocks.stream.mockImplementation(async () => reply());
    expect(await identifyCard({ data: { front: "data:image/jpeg;base64,example", back: null } })).toMatchObject({ player: "Sample" });
    expect(mocks.stream).toHaveBeenCalledWith(expect.objectContaining({ model: "openai/gpt-6-astra", reasoning: { effort: "low" } }));
    expect(mocks.valuation).not.toHaveBeenCalled();
  });
  it("asks for parallels on single scans but not on batch scans", async () => {
    mocks.stream.mockImplementation(async () => reply());
    await identifyCard({ data: { front: "data:image/jpeg;base64,example", back: null } });
    await identifyCard({ data: { front: "data:image/jpeg;base64,example", back: null, variations: false } });
    const prompt = (call: number) => mocks.stream.mock.calls[call]?.[0].input[0].content[0].text as string;
    expect(prompt(0)).toContain('"variations":[');
    expect(prompt(0)).toContain("3-4 most probable parallels");
    expect(prompt(1)).not.toMatch(/variations|parallels\/variations/);
    expect(prompt(1)).toContain('"confidence":number}.');
    expect(prompt(1)).toContain("set_name must NOT include the parallel name.");
  });
  it("disables cache writes without breakpoints on single and batch scans", async () => {
    mocks.stream.mockImplementation(async () => reply());
    for (const variations of [true, false]) {
      await identifyCard({ data: { front: "front-photo", back: "back-photo", variations } });
    }
    expect(mocks.stream).toHaveBeenCalledTimes(2);
    for (const [request] of mocks.stream.mock.calls) {
      expect(request.prompt_cache_options).toEqual({ mode: "explicit" });
      expect(JSON.stringify(request)).not.toContain("prompt_cache_breakpoint");
      expect(request.input[0].content.slice(1)).toEqual([
        { type: "input_image", image_url: "front-photo", detail: "auto" },
        { type: "input_image", image_url: "back-photo", detail: "auto" },
      ]);
    }
  });
  it("does not return a partial identification from an incomplete stream", async () => {
    mocks.stream.mockImplementation(async () => (async function* () {
      yield { type: "response.output_text.delta", delta: '{"player":"Sample"}' };
      yield { type: "response.incomplete" };
    })());
    await expect(identifyCard({ data: { front: "front-photo", back: null } })).rejects.toThrow("AI request failed");
  });
});
