import { describe, expect, it } from "vitest";

import { CardEdit, ebayNote, valueEdit } from "@/lib/api-schemas/card";

describe("editing a card's value from the phone", () => {
  it("keeps the saved value and its source when the amount is unchanged or not sent", () => {
    expect(valueEdit(179.95, 179.95)).toBe("keep");
    expect(valueEdit(179.95, undefined)).toBe("keep");
    expect(valueEdit(null, null)).toBe("keep");
  });
  it("treats a different typed amount as the collector's own value", () => {
    expect(valueEdit(179.95, 200)).toBe("set");
    expect(valueEdit(null, 5)).toBe("set");
    expect(valueEdit(5, 0)).toBe("set");
  });
  it("clears the value when the field is emptied", () => {
    expect(valueEdit(179.95, null)).toBe("clear");
  });
});

describe("card edit input", () => {
  const id = "00000000-0000-4000-8000-000000000000";
  it("requires a player name when one is sent", () => {
    expect(CardEdit.safeParse({ id, player: "  " }).success).toBe(false);
    expect(CardEdit.safeParse({ id, notes: "Bought at the Dallas show" }).success).toBe(true);
  });
  it("never accepts a verification status", () => {
    expect(CardEdit.parse({ id, verification: "authenticated" })).not.toHaveProperty(
      "verification",
    );
  });
});

describe("eBay note", () => {
  it("always says these are asking prices, not sold", () => {
    expect(ebayNote(50, 104, 625)).toBe(
      "eBay asking price (not sold): median of 50 active listings, range $104–$625.",
    );
  });
});
