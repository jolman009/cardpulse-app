import { describe, expect, it } from "vitest";
import { advise } from "@/lib/advisor";

const card = { id: "c", estimated_value: 100, purchase_price: null, grading_company: null };
const insp = { centering: { front_lr: "", front_tb: "", back_lr: null, back_tb: null }, subgrades: { centering: 9, corners: 9, edges: 9, surface: 9 }, flaws: [], grade_low: 9, grade_high: 10, summary: "", confidence: 0.9, graded_value: 200, raw_value: 100 };

describe("advise", () => {
  it("grades when the inspection says submit after the $39.99 fee", () => {
    expect(advise(card, insp, null)).toMatchObject({ action: "grade", impact: 60.01 });
  });
  it("does not recommend grading when the new Value fee eats the gain", () => {
    expect(advise(card, { ...insp, graded_value: 135 }, null)).toBeNull();
  });
  it("checks a higher tier instead of using Value above $500", () => {
    expect(advise(card, { ...insp, graded_value: 501 }, null)).toMatchObject({ action: "inspect", impact: null });
  });
  it("does not grade an already graded card", () => {
    expect(advise({ ...card, grading_company: "PSA" }, insp, null)).toBeNull();
  });
  it("sells when eBay asking is 15%+ above the estimate", () => {
    expect(advise(card, null, 115)?.action).toBe("sell");
  });
  it("trades when eBay asking is 15%+ below the estimate", () => {
    expect(advise(card, null, 85)?.action).toBe("trade");
  });
  it("sells at +50% over cost and trades at −30%", () => {
    expect(advise({ ...card, purchase_price: 60, estimated_value: 90 }, null, null)?.action).toBe("sell");
    expect(advise({ ...card, purchase_price: 100, estimated_value: 40 }, null, null)?.action).toBe("trade");
  });
  it("suggests inspecting raw cards worth $50+ with no inspection", () => {
    expect(advise(card, null, null)?.action).toBe("inspect");
    expect(advise({ ...card, estimated_value: 49 }, null, null)).toBeNull();
  });
});
