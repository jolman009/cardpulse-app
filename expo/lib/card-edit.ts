// Pure rules for the card edit form; no react-native imports so `bun test` can run them.
import type { GetCardOutput, UpdateCardInput } from "./api.gen";
import { parseMoney, parseYear, type ScanFields, SPORTS } from "./scan-form";

export type EditFields = ScanFields & { notes: string; forTrade: boolean };

export function fieldsFromCard(card: GetCardOutput): EditFields {
  return {
    player: card.player,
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
    purchasePrice: card.purchasePrice != null ? card.purchasePrice.toFixed(2) : "",
    estimatedValue: card.estimatedValue != null ? card.estimatedValue.toFixed(2) : "",
    notes: card.notes ?? "",
    forTrade: card.forTrade,
  };
}

/** Whether the typed value differs from the saved one, so the form can say it will be saved as the collector's own. */
export function valueChanged(card: GetCardOutput, typed: string): boolean {
  const value = parseMoney(typed);
  if (Number.isNaN(value)) return false;
  if (value == null || card.estimatedValue == null) return value !== card.estimatedValue;
  return Math.abs(value - card.estimatedValue) >= 0.005;
}

/** The save request for a validated form. A sport the form does not offer is left as it is saved. */
export function toUpdateCardInput(id: string, fields: EditFields): UpdateCardInput {
  const text = (value: string) => value.trim() || null;
  const sport = (SPORTS as readonly string[]).includes(fields.category ?? "") ? (fields.category as (typeof SPORTS)[number]) : undefined;
  return {
    id,
    player: fields.player.trim(),
    team: text(fields.team),
    year: parseYear(fields.year),
    manufacturer: text(fields.manufacturer),
    setName: text(fields.setName),
    cardNumber: text(fields.cardNumber),
    ...(fields.category == null ? { category: null } : sport ? { category: sport } : {}),
    condition: text(fields.condition),
    gradingCompany: text(fields.gradingCompany),
    grade: text(fields.grade),
    certNumber: text(fields.certNumber),
    purchasePrice: parseMoney(fields.purchasePrice),
    estimatedValue: parseMoney(fields.estimatedValue),
    notes: text(fields.notes),
    forTrade: fields.forTrade,
  };
}
