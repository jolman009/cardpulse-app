import { describe, expect, it } from "vitest";
import { gradeVerdict } from "@/lib/grading";

describe("gradeVerdict", () => {
  it("submits when graded value beats raw value plus fee", () => {
    expect(gradeVerdict({ graded_value: 100, raw_value: 30, confidence: 0.8, grade_low: 9 }, 25)).toMatchObject({ label: "Submit", net: 45 });
  });
  it("keeps raw when the fee eats the gain", () => {
    expect(gradeVerdict({ graded_value: 40, raw_value: 30, confidence: 0.8, grade_low: 9 }, 25).label).toBe("Keep raw");
  });
  it("asks for in-person look when confidence is low", () => {
    expect(gradeVerdict({ graded_value: 500, raw_value: 10, confidence: 0.3, grade_low: 9 }).label).toBe("Inspect in person");
  });
});
