import { describe, expect, it } from "vitest";
import type { Card } from "@/lib/cards";
import { buildPortfolioReport, topRows } from "@/lib/report";
import { buildReportPdf } from "@/lib/report-pdf";

const card = (over: Partial<Card>) =>
  ({
    id: Math.random().toString(36).slice(2),
    player: "Player",
    category: "Baseball",
    grading_company: null,
    grade: null,
    purchase_price: null,
    estimated_value: null,
    verification: "unverified",
    year: 2020,
    set_name: "Topps Chrome",
    manufacturer: "Topps",
    card_number: "1",
    cert_number: null,
    front_path: null,
    ...over,
  }) as Card;

const cards = [
  card({
    player: "A",
    estimated_value: 300,
    purchase_price: 100,
    grading_company: "PSA",
    grade: "10",
    verification: "graded",
  }),
  card({ player: "B", estimated_value: 50, purchase_price: 80, category: "Basketball" }),
  card({ player: "C", estimated_value: 20 }),
  card({ player: "D", purchase_price: 10, category: null }),
];

describe("buildPortfolioReport", () => {
  const r = buildPortfolioReport(cards);

  it("totals estimated values and counts unvalued cards as $0", () => {
    expect(r.totalValue).toBe(370);
    expect(r.cardCount).toBe(4);
    expect(r.valuedCount).toBe(3);
  });
  it("measures gain only on cards that have a purchase price", () => {
    expect(r.costedCount).toBe(3);
    expect(r.costBasis).toBe(190);
    expect(r.costedValue).toBe(350);
    expect(r.gain).toBe(160);
  });
  it("reports no gain when no card has a purchase price", () => {
    expect(buildPortfolioReport([card({ estimated_value: 40 })]).gain).toBeNull();
  });
  it("splits graded and raw by grading company", () => {
    expect([r.gradedCount, r.gradedValue, r.rawCount, r.rawValue]).toEqual([1, 300, 3, 70]);
    expect(r.byGrade).toEqual([
      { label: "PSA 10", count: 1, value: 300 },
      { label: "Raw", count: 3, value: 70 },
    ]);
  });
  it("groups by sport, highest value first, with missing sports as Other", () => {
    expect(r.bySport).toEqual([
      { label: "Baseball", count: 2, value: 320 },
      { label: "Basketball", count: 1, value: 50 },
      { label: "Other", count: 1, value: 0 },
    ]);
  });
  it("lists holdings by value with unvalued cards last", () => {
    expect(r.holdings.map((c) => c.player)).toEqual(["A", "B", "C", "D"]);
  });
  it("folds long tables into an Other row without losing value", () => {
    const rows = topRows(r.bySport, 2);
    expect(rows).toEqual([
      { label: "Baseball", count: 2, value: 320 },
      { label: "Other (2)", count: 2, value: 50 },
    ]);
  });
});

describe("buildReportPdf", () => {
  it("produces a multi-page PDF even with names outside Latin-1", async () => {
    const many = Array.from({ length: 60 }, (_, i) =>
      card({ player: `大谷 翔平 Ohtani ${i}`, estimated_value: i }),
    );
    const { bytes, pages } = await buildReportPdf(buildPortfolioReport(many), {
      generatedAt: new Date("2026-12-09T12:00:00Z"),
    });
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
    expect(pages).toBeGreaterThan(2);
  });
});
