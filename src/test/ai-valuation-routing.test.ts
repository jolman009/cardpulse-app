import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ valuation: vi.fn(), auth: { name: "required-auth" } }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: mocks.auth }));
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
  it("preserves Astra for photo identification instead of using Mini", async () => {
    vi.stubEnv("LOVABLE_API_KEY", "unit-test-only");
    const fetch = vi.fn().mockResolvedValue(new Response('data: {"type":"response.output_text.delta","delta":"{\\"player\\":\\"Sample\\"}"}\n\n'));
    vi.stubGlobal("fetch", fetch);
    try {
      expect(await identifyCard({ data: { front: "data:image/jpeg;base64,example", back: null } })).toMatchObject({ player: "Sample" });
      const request = fetch.mock.calls[0]?.[1];
      expect(JSON.parse(request.body)).toMatchObject({ model: "openai/gpt-6-astra" });
      expect(mocks.valuation).not.toHaveBeenCalled();
    } finally { vi.unstubAllEnvs(); }
  });
});