import { expect, test } from "bun:test";

import type { GetCardOutput } from "./api.gen";
import { fieldsFromCard, toUpdateCardInput, valueChanged } from "./card-edit";

const card: GetCardOutput = {
  id: "00000000-0000-4000-8000-000000000000", player: "Joe Montana", team: "San Francisco 49ers", year: 1981, manufacturer: "Topps",
  setName: null, cardNumber: "216", category: "Football", condition: null, gradingCompany: null, grade: null, certNumber: null,
  verificationLabel: "Unverified", forTrade: false, purchasePrice: 30, estimatedValue: 179.95, valueSourceLabel: "eBay asking price",
  valueNote: null, notes: null, frontPhotoUrl: null, backPhotoUrl: null, containers: [], valueHistory: [], createdAt: "2026-10-15T00:00:00.000Z",
};

test("an untouched form sends the saved value back unchanged", () => {
  const input = toUpdateCardInput(card.id, fieldsFromCard(card));
  expect(input.estimatedValue).toBe(179.95);
  expect(input.purchasePrice).toBe(30);
  expect(input.category).toBe("Football");
  expect(valueChanged(card, fieldsFromCard(card).estimatedValue)).toBe(false);
});

test("typing a new amount or emptying the field counts as a change", () => {
  expect(valueChanged(card, "200")).toBe(true);
  expect(valueChanged(card, "")).toBe(true);
  expect(valueChanged(card, "$179.95")).toBe(false);
  expect(valueChanged(card, "abc")).toBe(false);
});

test("blank text clears a detail, notes are trimmed, and For trade is sent", () => {
  const input = toUpdateCardInput(card.id, { ...fieldsFromCard(card), team: "  ", notes: " Bought at the Dallas show ", forTrade: true, estimatedValue: "" });
  expect(input.team).toBeNull();
  expect(input.notes).toBe("Bought at the Dallas show");
  expect(input.forTrade).toBe(true);
  expect(input.estimatedValue).toBeNull();
});

test("a sport the form does not offer is left alone, and Not set clears it", () => {
  expect("category" in toUpdateCardInput(card.id, { ...fieldsFromCard(card), category: "Golf" })).toBe(false);
  expect(toUpdateCardInput(card.id, { ...fieldsFromCard(card), category: null }).category).toBeNull();
});
