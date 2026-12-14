import { describe, it, expect } from "vitest";
import { cashToBalance, money, parseAmount, summarizeTrade } from "@/lib/trade";

const v = (...values: (number | null)[]) => values.map((value) => ({ value }));

describe("trade desk", () => {
  it("totals each side and shows the difference", () => {
    const s = summarizeTrade({ mine: v(120, 125), theirs: v(210), cashMine: null, cashTheirs: null });
    expect(s.give).toBe(245);
    expect(s.get).toBe(210);
    expect(s.diff).toBe(-35);
    expect(s.verdict).toBe("short");
    expect(s.balance).toBe(86);
  });
  it("favors you when you receive more than you give", () => {
    const s = summarizeTrade({ mine: v(85), theirs: v(120), cashMine: null, cashTheirs: null });
    expect(s.diff).toBe(35);
    expect(s.verdict).toBe("favor");
  });
  it("counts cash on the side that adds it", () => {
    const s = summarizeTrade({ mine: v(245), theirs: v(210), cashMine: null, cashTheirs: 20 });
    expect(s.get).toBe(230);
    expect(s.diff).toBe(-15);
  });
  it("balancing cash comes from the side with less card value and makes the deal even", () => {
    const mine = v(120, 125), theirs = v(210);
    const cash = cashToBalance(mine, theirs);
    expect(cash).toEqual({ cashMine: 0, cashTheirs: 35 });
    const s = summarizeTrade({ mine, theirs, ...cash });
    expect(s.verdict).toBe("even");
    expect(s.balance).toBe(100);
    expect(cashToBalance(theirs, mine)).toEqual({ cashMine: 35, cashTheirs: 0 });
  });
  it("counts cards without a value as $0 and reports them", () => {
    const s = summarizeTrade({ mine: v(50, null), theirs: v(null), cashMine: null, cashTheirs: null });
    expect(s.give).toBe(50);
    expect(s.get).toBe(0);
    expect(s.unvalued).toBe(2);
    expect(s.balance).toBe(0);
  });
  it("an empty desk has no verdict or balance", () => {
    const s = summarizeTrade({ mine: [], theirs: [], cashMine: null, cashTheirs: null });
    expect(s.verdict).toBe("empty");
    expect(s.balance).toBeNull();
  });
  it("keeps cents exact", () => {
    const s = summarizeTrade({ mine: v(0.1, 0.2), theirs: v(0.3), cashMine: null, cashTheirs: null });
    expect(s.verdict).toBe("even");
  });
  it("reads typed amounts and rejects negatives and text", () => {
    expect(parseAmount("$1,250.50")).toBe(1250.5);
    expect(parseAmount("")).toBeNull();
    expect(parseAmount("-5")).toBeNull();
    expect(parseAmount("abc")).toBeNull();
    expect(money(35)).toBe("$35");
    expect(money(35.5)).toBe("$35.50");
  });
});
