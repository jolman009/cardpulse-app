import { describe, expect, it } from "vitest";

import { valueSeries, valueSourceLabel, verificationLabel } from "@/lib/value-series";

describe("valueSeries", () => {
  it("replaces a card's earlier value instead of adding to it", () => {
    const series = valueSeries();
    series.add({ cardId: "a", value: 10 });
    series.add({ cardId: "b", value: 5 });
    series.add({ cardId: "a", value: 25.5 });
    expect(series.last(12)).toEqual([10, 15, 30.5]);
  });

  it("keeps only the most recent totals", () => {
    const series = valueSeries();
    for (let i = 1; i <= 15; i += 1) series.add({ cardId: `c${i}`, value: 1 });
    expect(series.last(12)).toEqual([4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
  });

  it("is empty with no history", () => {
    expect(valueSeries().last(12)).toEqual([]);
  });
});

describe("verificationLabel", () => {
  it("never shows an unknown status as verified", () => {
    expect(verificationLabel("graded")).toBe("Graded");
    expect(verificationLabel("something_new")).toBe("Unverified");
    expect(verificationLabel(null)).toBe("Unverified");
  });
});

describe("valueSourceLabel", () => {
  it("labels AI estimates and asking prices as what they are", () => {
    expect(valueSourceLabel("ai_estimate")).toBe("AI estimate");
    expect(valueSourceLabel("ebay_asking")).toBe("eBay asking price");
    expect(valueSourceLabel("user")).toBe("Your value");
    expect(valueSourceLabel("mystery")).toBe("Estimate");
  });
});
