import { describe, expect, it } from "vitest";

import { scanVerification, toIdentifiedCard } from "@/lib/api-schemas/scan";
import { IdentifiedCard } from "@/lib/api-schemas/scan";

describe("phone scan identification", () => {
  it("maps a normal AI reply to the phone's fields", () => {
    const card = toIdentifiedCard({
      player: "Stephen Curry", team: "Warriors", year: 2019, manufacturer: "Panini", set_name: "Prizm", card_number: "98",
      condition: "Near mint", grading_company: "PSA", grade: "10", cert_number: "12345678", category: "Basketball",
      estimated_value: 42.499, value_note: "Assumes PSA 10.", confidence: 0.91,
    });
    expect(IdentifiedCard.parse(card)).toEqual(card);
    expect(card).toMatchObject({ player: "Stephen Curry", setName: "Prizm", cardNumber: "98", gradingCompany: "PSA", estimatedValue: 42.5, confidence: 0.91 });
  });
  it("turns unusable values into unknown instead of guessing", () => {
    const card = toIdentifiedCard({ player: "  ", year: "about 1990", category: "Golf", estimated_value: -5, confidence: 7, grade: 9.5, card_number: 12 });
    expect(card).toMatchObject({ player: null, year: null, category: null, estimatedValue: null, confidence: null, grade: "9.5", cardNumber: "12" });
    expect(IdentifiedCard.parse(toIdentifiedCard(null)).player).toBeNull();
  });
  it("reads numbers the AI wrote as text", () => {
    expect(toIdentifiedCard({ year: "1986", estimated_value: "$1,250.00", category: "football" })).toMatchObject({ year: 1986, estimatedValue: 1250, category: "Football" });
  });
  it("marks a card graded only with both a grader and a grade", () => {
    expect(scanVerification("PSA", "10")).toBe("graded");
    expect(scanVerification("PSA", null)).toBe("unverified");
    expect(scanVerification(" ", "10")).toBe("unverified");
  });
});
