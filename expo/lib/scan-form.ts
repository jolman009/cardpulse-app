// Pure rules for the Scan tab's review form; no react-native imports so `bun test` can run them.
import type { CreateCardInput, IdentifyCardPhotosOutput } from "./api.gen";

export const SPORTS = ["Baseball", "Basketball", "Football", "Hockey", "Soccer", "Other"] as const;
type Sport = (typeof SPORTS)[number];

/** What the person sees and types; numbers stay text until the card is saved. */
export type ScanFields = {
  player: string;
  team: string;
  year: string;
  manufacturer: string;
  setName: string;
  cardNumber: string;
  category: string | null;
  condition: string;
  gradingCompany: string;
  grade: string;
  certNumber: string;
  purchasePrice: string;
  estimatedValue: string;
};

export const EMPTY_FIELDS: ScanFields = {
  player: "", team: "", year: "", manufacturer: "", setName: "", cardNumber: "", category: null,
  condition: "", gradingCompany: "", grade: "", certNumber: "", purchasePrice: "", estimatedValue: "",
};

export function fieldsFromIdentified(card: IdentifyCardPhotosOutput): ScanFields {
  return {
    player: card.player ?? "",
    team: card.team ?? "",
    year: card.year != null ? String(card.year) : "",
    manufacturer: card.manufacturer ?? "",
    setName: card.setName ?? "",
    cardNumber: card.cardNumber ?? "",
    category: card.category,
    condition: card.condition ?? "",
    gradingCompany: card.gradingCompany ?? "",
    grade: card.grade ?? "",
    certNumber: card.certNumber ?? "",
    purchasePrice: "",
    estimatedValue: card.estimatedValue != null ? card.estimatedValue.toFixed(2) : "",
  };
}

/** Reads an amount the way people type it: "$1,250.5", "12", " 3.00 ". Blank is null; anything else unreadable is NaN. */
export function parseMoney(text: string): number | null {
  const cleaned = text.replace(/[$,\s]/g, "");
  if (!cleaned) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return Number.NaN;
  return Number(cleaned);
}

export function parseYear(text: string): number | null {
  const cleaned = text.trim();
  if (!cleaned) return null;
  const year = /^\d{4}$/.test(cleaned) ? Number(cleaned) : Number.NaN;
  return year >= 1800 && year <= 2100 ? year : Number.NaN;
}

export type FieldErrors = Partial<Record<"player" | "year" | "purchasePrice" | "estimatedValue", string>>;

export function validateFields(fields: ScanFields): FieldErrors {
  const errors: FieldErrors = {};
  if (!fields.player.trim()) errors.player = "Add the player's name.";
  if (Number.isNaN(parseYear(fields.year))) errors.year = "Use a four-digit year, like 1986.";
  if (Number.isNaN(parseMoney(fields.purchasePrice))) errors.purchasePrice = "Use an amount, like 12.50.";
  if (Number.isNaN(parseMoney(fields.estimatedValue))) errors.estimatedValue = "Use an amount, like 12.50.";
  return errors;
}

/** Turns the reviewed form into the save request. The value counts as the AI's only while it still equals the AI's estimate. */
export function toCreateCardInput(
  fields: ScanFields,
  ai: { estimatedValue: number | null; valueNote: string | null },
  photos: { front: string | null; back: string | null },
): CreateCardInput {
  const text = (value: string) => value.trim() || null;
  const value = parseMoney(fields.estimatedValue);
  const fromAi = value != null && ai.estimatedValue != null && Math.abs(value - ai.estimatedValue) < 0.005;
  return {
    player: fields.player.trim(),
    team: text(fields.team),
    year: parseYear(fields.year),
    manufacturer: text(fields.manufacturer),
    setName: text(fields.setName),
    cardNumber: text(fields.cardNumber),
    category: (SPORTS as readonly string[]).includes(fields.category ?? "") ? (fields.category as Sport) : null,
    condition: text(fields.condition),
    gradingCompany: text(fields.gradingCompany),
    grade: text(fields.grade),
    certNumber: text(fields.certNumber),
    purchasePrice: parseMoney(fields.purchasePrice),
    estimatedValue: value,
    valueSource: fromAi ? "ai_estimate" : "user",
    valueNote: fromAi ? ai.valueNote : null,
    frontPhoto: photos.front,
    backPhoto: photos.back,
  };
}

/** Scales a photo down so its longer side is at most `max`; never scales up. */
export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  if (!(width > 0) || !(height > 0)) throw new Error("This photo could not be read.");
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}
