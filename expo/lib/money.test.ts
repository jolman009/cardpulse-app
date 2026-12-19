import { expect, test } from "bun:test";

import { money } from "./money";

test("formats dollars with separators and cents", () => {
  expect(money(1483.93)).toBe("$1,483.93");
  expect(money(3.5)).toBe("$3.50");
  expect(money(0)).toBe("$0.00");
  expect(money(1234567)).toBe("$1,234,567.00");
});
