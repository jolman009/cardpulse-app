import { z } from "zod/v4";

export const SCAN_SPORTS = ["Baseball", "Basketball", "Football", "Hockey", "Soccer", "Other"] as const;

const text = z.string().nullable();

/** What the phone gets back from a photo identification; every field can be unknown. */
export const IdentifiedCard = z.object({
  player: text,
  team: text,
  year: z.number().int().nullable(),
  manufacturer: text,
  setName: text,
  cardNumber: text,
  condition: text,
  gradingCompany: text,
  grade: text,
  certNumber: text,
  category: text,
  estimatedValue: z.number().nullable(),
  valueNote: text,
  confidence: z.number().nullable(),
});
export type IdentifiedCard = z.infer<typeof IdentifiedCard>;

function str(value: unknown): string | null {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed && !/^(null|unknown|n\/a)$/i.test(trimmed) ? trimmed.slice(0, 300) : null;
}

function num(value: unknown): number | null {
  const parsed = typeof value === "string" ? Number(value.replace(/[$,\s]/g, "")) : value;
  return typeof parsed === "number" && Number.isFinite(parsed) ? parsed : null;
}

/** The AI's reply is free-form JSON: keep what is usable and turn everything else into "unknown", never a guess. */
export function toIdentifiedCard(raw: unknown): IdentifiedCard {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const year = num(r["year"]);
  const value = num(r["estimated_value"]);
  const confidence = num(r["confidence"]);
  const sport = str(r["category"])?.toLowerCase();
  return {
    player: str(r["player"]),
    team: str(r["team"]),
    year: year != null && Number.isInteger(year) && year >= 1800 && year <= 2100 ? year : null,
    manufacturer: str(r["manufacturer"]),
    setName: str(r["set_name"]),
    cardNumber: str(r["card_number"]),
    condition: str(r["condition"]),
    gradingCompany: str(r["grading_company"]),
    grade: str(r["grade"]),
    certNumber: str(r["cert_number"]),
    category: SCAN_SPORTS.find((name) => name.toLowerCase() === sport) ?? null,
    estimatedValue: value != null && value >= 0 ? Math.round(value * 100) / 100 : null,
    valueNote: str(r["value_note"]),
    confidence: confidence != null && confidence >= 0 && confidence <= 1 ? confidence : null,
  };
}

/** Graded only when both the grader and the grade are known, as the website's scan does. */
export function scanVerification(gradingCompany: string | null | undefined, grade: string | null | undefined): "graded" | "unverified" {
  return gradingCompany?.trim() && grade?.trim() ? "graded" : "unverified";
}
