import { describe, it, expect } from "vitest";
import { freshnessOf, lastValuedMap } from "@/lib/freshness";
const now = Date.parse("2026-11-04T00:00:00Z");
const ago = (d: number) => new Date(now - d * 86_400_000).toISOString();
describe("freshness", () => {
  it("fresh within 30 days", () => expect(freshnessOf(ago(29), now)).toBe("fresh"));
  it("stale 30-90 days", () => expect(freshnessOf(ago(45), now)).toBe("stale"));
  it("outdated over 90 days", () => expect(freshnessOf(ago(91), now)).toBe("outdated"));
  it("never valued is outdated", () => expect(freshnessOf(undefined, now)).toBe("outdated"));
  it("uses latest valuation", () =>
    expect(lastValuedMap([{ card_id: "a", recorded_at: ago(100) }, { card_id: "a", recorded_at: ago(1) }]).get("a")).toBe(ago(1)));
});
