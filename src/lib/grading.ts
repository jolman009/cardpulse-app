// PSA US Value tier: https://www.psacard.com/services/tradingcardgrading
export const GRADING_FEE = 39.99;
export const PSA_VALUE_MAX_INSURED = 500;

export type Inspection = {
  centering: { front_lr: string; front_tb: string; back_lr: string | null; back_tb: string | null };
  subgrades: { centering: number; corners: number; edges: number; surface: number };
  flaws: string[];
  grade_low: number;
  grade_high: number;
  summary: string;
  confidence: number;
  graded_value: number | null;
  raw_value: number | null;
};

export type Verdict = { label: "Submit" | "Keep raw" | "Inspect in person"; net: number | null; reason: string };

/** Worth grading? Net = projected graded value − raw value − fee. */
export function gradeVerdict(i: Pick<Inspection, "graded_value" | "raw_value" | "confidence" | "grade_low">, fee = GRADING_FEE): Verdict {
  if (i.confidence < 0.5) return { label: "Inspect in person", net: null, reason: "Photos weren't clear enough to judge reliably." };
  if (i.graded_value == null || i.raw_value == null) return { label: "Inspect in person", net: null, reason: "No value estimate to compare against." };
  if (i.graded_value > PSA_VALUE_MAX_INSURED) return { label: "Inspect in person", net: null, reason: `Projected graded value exceeds PSA Value’s $${PSA_VALUE_MAX_INSURED} insured-value limit — check a higher service tier and its fee before submitting.` };
  const net = Math.round((i.graded_value - i.raw_value - fee) * 100) / 100;
  if (net > 0 && i.grade_low >= 8) return { label: "Submit", net, reason: `Grading likely adds about $${Math.round(net)} after the $${fee} fee.` };
  return { label: "Keep raw", net, reason: net <= 0 ? `The $${fee} fee likely costs more than grading adds.` : "Expected grade is too low to be safe." };
}
