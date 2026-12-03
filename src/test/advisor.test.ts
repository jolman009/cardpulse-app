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
  it("sells at a 10% asking premium but not below it", () => {
    const graded = { ...card, grading_company: "PSA" };
    expect(advise(graded, null, 110)?.action).toBe("sell");
    expect(advise(graded, null, 109.99)).toBeNull();
  });
  it("trades at a 10% asking discount but not above it", () => {
    const graded = { ...card, grading_company: "PSA" };
    expect(advise(graded, null, 90)?.action).toBe("trade");
    expect(advise(graded, null, 90.01)).toBeNull();
  });
  it("sells at a 25% estimated gain over cost but not below it", () => {
    const purchased = { ...card, purchase_price: 100, grading_company: "PSA" };
    expect(advise({ ...purchased, estimated_value: 125 }, null, null)?.action).toBe("sell");
    expect(advise({ ...purchased, estimated_value: 124.99 }, null, null)).toBeNull();
  });
  it("keeps the trade loss cutoff at −30%", () => {
    const purchased = { ...card, purchase_price: 100, grading_company: "PSA" };
    expect(advise({ ...purchased, estimated_value: 70 }, null, null)?.action).toBe("trade");
    expect(advise({ ...purchased, estimated_value: 70.01 }, null, null)).toBeNull();
  });
  it("suggests inspecting raw cards worth $50+ with no inspection", () => {
    expect(advise(card, null, null)?.action).toBe("inspect");
    expect(advise({ ...card, estimated_value: 49 }, null, null)).toBeNull();
  });
});
