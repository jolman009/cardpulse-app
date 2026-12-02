import { describe, expect, it } from "vitest";
import { GRADING_FEE, PSA_VALUE_MAX_INSURED, gradeVerdict } from "@/lib/grading";

describe("gradeVerdict", () => {
  it("submits when graded value beats raw value plus fee", () => {
    expect(GRADING_FEE).toBe(39.99);
    expect(gradeVerdict({ graded_value: 100, raw_value: 30, confidence: 0.8, grade_low: 9 })).toMatchObject({ label: "Submit", net: 30.01 });
  });
  it("keeps raw when the fee eats the gain", () => {
    expect(gradeVerdict({ graded_value: 65, raw_value: 30, confidence: 0.8, grade_low: 9 }).label).toBe("Keep raw");
  });
  it("includes $500 but excludes higher projected graded values from PSA Value", () => {
    expect(PSA_VALUE_MAX_INSURED).toBe(500);
    expect(gradeVerdict({ graded_value: 500, raw_value: 100, confidence: 0.8, grade_low: 9 })).toMatchObject({ label: "Submit", net: 360.01 });
    expect(gradeVerdict({ graded_value: 500.01, raw_value: 100, confidence: 0.8, grade_low: 9 })).toMatchObject({ label: "Inspect in person", net: null });
  });
  it("asks for in-person look when confidence is low", () => {
    expect(gradeVerdict({ graded_value: 500, raw_value: 10, confidence: 0.3, grade_low: 9 }).label).toBe("Inspect in person");
  });
});
