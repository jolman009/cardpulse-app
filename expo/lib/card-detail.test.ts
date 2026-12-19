import { expect, test } from "bun:test";

import { gainLine, setLine } from "./card-detail";

test("gain compares the value with what was paid", () => {
  expect(gainLine(42, 30)).toEqual({ text: "+$12.00 (+40.0%) on $30.00 paid", up: true });
  expect(gainLine(15, 20)).toEqual({ text: "-$5.00 (-25.0%) on $20.00 paid", up: false });
});

test("no gain line without both a value and a price paid", () => {
  expect(gainLine(null, 30)).toBeNull();
  expect(gainLine(42, null)).toBeNull();
});

test("a free card shows the gain without a percentage", () => {
  expect(gainLine(5, 0)).toEqual({ text: "+$5.00 on $0.00 paid", up: true });
});

test("set line falls back to the manufacturer and to Unknown set", () => {
  expect(setLine({ year: 1981, setName: null, manufacturer: "Topps", cardNumber: "216" })).toBe("1981 Topps · #216");
  expect(setLine({ year: null, setName: null, manufacturer: null, cardNumber: null })).toBe("Unknown set");
});
