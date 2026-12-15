import { describe, it, expect } from "vitest";
import type { Card } from "@/lib/cards";
import { showcaseCards } from "@/lib/showcase";

const card = (over: Partial<Card>): Card => ({
  id: "a", user_id: "u", player: "Player", team: null, year: 2023, manufacturer: "Panini", set_name: "Prizm", card_number: "12",
  condition: null, grading_company: null, grade: null, cert_number: "CERT-991", category: "Football", estimated_value: 10,
  purchase_price: 4, notes: "bought from Mike", value_note: "private note", verification: "unverified", front_path: null, back_path: null,
  for_trade: true, created_at: "2026-01-01", updated_at: "2026-01-01", ...over,
});

describe("showcase", () => {
  it("shows only cards marked for trade", () => {
    const out = showcaseCards([card({ id: "a" }), card({ id: "b", for_trade: false })]);
    expect(out.map((c) => c.id)).toEqual(["a"]);
  });
  it("never carries what you paid, notes, value notes or cert numbers", () => {
    const text = JSON.stringify(showcaseCards([card({})]));
    for (const secret of ["bought from Mike", "private note", "CERT-991", "purchase", "notes", "\"u\""]) expect(text).not.toContain(secret);
    expect(text).not.toMatch(/:4[,}]/);
  });
  it("lists the highest value first and unvalued cards last", () => {
    const out = showcaseCards([card({ id: "low", estimated_value: 5 }), card({ id: "none", estimated_value: null }), card({ id: "high", estimated_value: 90 })]);
    expect(out.map((c) => c.id)).toEqual(["high", "low", "none"]);
  });
  it("labels graded and raw cards", () => {
    const out = showcaseCards([card({ id: "g", grading_company: "PSA", grade: "10", estimated_value: 2 }), card({ id: "r", estimated_value: 1 })]);
    expect(out.map((c) => c.grade)).toEqual(["PSA 10", "Raw"]);
  });
});
