import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ stream: vi.fn() }));
vi.mock("@/lib/ai-gateway.server", () => ({ streamResponse: mocks.stream, GatewayError: class extends Error {} }));
import { lighterValuation } from "@/lib/valuation.server";

function events(text: string, end = "response.completed") {
  return (async function* () {
    yield { type: "response.output_text.delta", delta: text.slice(0, 12) };
    yield { type: "response.output_text.delta", delta: text.slice(12) };
    yield { type: end };
  })();
}

describe("lighter text-only valuation", () => {
  beforeEach(() => mocks.stream.mockReset());
  it("uses the lighter model once with text-only input and the existing prompt", async () => {
    mocks.stream.mockResolvedValue(events('{"estimated_value":5,"value_note":"Assumes raw near mint."}'));
    expect(await lighterValuation({ player: "Sample" })).toEqual({ estimated_value: 5, value_note: "Assumes raw near mint." });
    expect(mocks.stream).toHaveBeenCalledTimes(1);
    expect(mocks.stream).toHaveBeenCalledWith(expect.objectContaining({ model: "openai/gpt-5.4-mini",
      input: [{ role: "user", content: [{ type: "input_text", text: expect.stringContaining('Card: {"player":"Sample"}') }] }],
    }));
  });
  it("preserves an unknown estimate instead of inventing zero", async () => {
    mocks.stream.mockResolvedValue(events('{"estimated_value":null,"value_note":"Unknown variant."}'));
    expect((await lighterValuation({})).estimated_value).toBeNull();
  });
  it.each(['{"estimated_value":-5,"value_note":"Raw"}', '{"estimated_value":"5","value_note":"Raw"}', '{"estimated_value":5}'])
    ("rejects invalid output without another paid call: %s", async (text) => {
      mocks.stream.mockResolvedValue(events(text));
      await expect(lighterValuation({})).rejects.toThrow();
      expect(mocks.stream).toHaveBeenCalledTimes(1);
    });
  it("rejects incomplete output without replaying inference", async () => {
    mocks.stream.mockResolvedValue(events('{"estimated_value":5,"value_note":"Raw"}', "response.incomplete"));
    await expect(lighterValuation({})).rejects.toThrow("could not be completed");
    expect(mocks.stream).toHaveBeenCalledTimes(1);
  });
});