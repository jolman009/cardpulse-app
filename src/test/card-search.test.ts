import { describe, expect, it } from "vitest";

import { cardSearchFilter } from "@/lib/card-search";

describe("cardSearchFilter", () => {
  it("searches player, team, set, manufacturer, card number and sport", () => {
    expect(cardSearchFilter("Curry")).toBe(
      'player.ilike."%Curry%",team.ilike."%Curry%",set_name.ilike."%Curry%",manufacturer.ilike."%Curry%",card_number.ilike."%Curry%",category.ilike."%Curry%"',
    );
  });

  it("also matches the year when the text is a four-digit year", () => {
    expect(cardSearchFilter("2023")).toContain("year.eq.2023");
    expect(cardSearchFilter("253")).not.toContain("year.eq");
  });

  it("keeps commas and brackets inside the quoted pattern and drops wildcards and quotes", () => {
    expect(cardSearchFilter('Marshall, Jr. (RC) 100%_"x\\')).toContain('player.ilike."%Marshall, Jr. (RC) 100 x%"');
  });

  it("returns nothing to filter on for blank or wildcard-only text", () => {
    expect(cardSearchFilter("   ")).toBeNull();
    expect(cardSearchFilter("%_")).toBeNull();
  });
});
