import { expect, test } from "bun:test";

import { EMPTY_FIELDS, fitWithin, parseMoney, parseYear, toCreateCardInput, validateFields } from "./scan-form";

test("reads amounts the way people type them", () => {
  expect(parseMoney("$1,250.5")).toBe(1250.5);
  expect(parseMoney(" 12 ")).toBe(12);
  expect(parseMoney("")).toBeNull();
  expect(parseMoney("about 5")).toBeNaN();
});

test("accepts only four-digit years", () => {
  expect(parseYear("1986")).toBe(1986);
  expect(parseYear("")).toBeNull();
  expect(parseYear("86")).toBeNaN();
});

test("a card needs a player name", () => {
  expect(validateFields(EMPTY_FIELDS).player).toBeDefined();
  expect(validateFields({ ...EMPTY_FIELDS, player: "Joe Montana", year: "1981", estimatedValue: "$40" })).toEqual({});
});

test("an untouched AI value stays an AI estimate; a typed one is the collector's", () => {
  const ai = { estimatedValue: 42.5, valueNote: "Assumes near mint." };
  const photos = { front: null, back: null };
  const kept = toCreateCardInput({ ...EMPTY_FIELDS, player: "Curry", estimatedValue: "42.50" }, ai, photos);
  expect(kept).toMatchObject({ estimatedValue: 42.5, valueSource: "ai_estimate", valueNote: "Assumes near mint." });
  const typed = toCreateCardInput({ ...EMPTY_FIELDS, player: "Curry", estimatedValue: "60" }, ai, photos);
  expect(typed).toMatchObject({ estimatedValue: 60, valueSource: "user", valueNote: null });
  const manual = toCreateCardInput({ ...EMPTY_FIELDS, player: " Curry ", team: " " }, { estimatedValue: null, valueNote: null }, photos);
  expect(manual).toMatchObject({ player: "Curry", team: null, estimatedValue: null, year: null });
});

test("photos shrink to the limit and never grow", () => {
  expect(fitWithin(3000, 4000, 900)).toEqual({ width: 675, height: 900 });
  expect(fitWithin(600, 800, 900)).toEqual({ width: 600, height: 800 });
});
