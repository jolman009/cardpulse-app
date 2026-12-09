import { collectionShareUrl, sharedCollectionValue } from "@/lib/sharing";

describe("collection sharing", () => {
  it("builds public links on the CardPulse domain", () => {
    const token = "9b743c72-0c9f-46b2-a1a5-c48a37ef4e71";
    expect(collectionShareUrl(token)).toBe(`https://cardpulse.app/collection/${token}`);
  });

  it("totals available estimates and treats missing values as zero", () => {
    expect(
      sharedCollectionValue([
        { estimated_value: 125.5 },
        { estimated_value: null },
        { estimated_value: 24.5 },
      ]),
    ).toBe(150);
  });

  it("returns zero for an empty collection", () => {
    expect(sharedCollectionValue([])).toBe(0);
  });
});
