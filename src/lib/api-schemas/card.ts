import { z } from "zod/v4";

import { SCAN_SPORTS } from "./scan";

const text = z.string().nullable();

/** Everything the phone's card screen shows about one card. */
export const CardDetail = z.object({
  id: z.uuid(),
  player: z.string(),
  team: text,
  year: z.number().nullable(),
  manufacturer: text,
  setName: text,
  cardNumber: text,
  category: text,
  condition: text,
  gradingCompany: text,
  grade: text,
  certNumber: text,
  verificationLabel: z.string(),
  forTrade: z.boolean(),
  purchasePrice: z.number().nullable(),
  estimatedValue: z.number().nullable(),
  // Where the current value came from, e.g. "AI estimate"; null when the card has no value history.
  valueSourceLabel: text,
  valueNote: text,
  notes: text,
  frontPhotoUrl: text,
  backPhotoUrl: text,
  // Names of the binders and boxes the card is filed in.
  containers: z.array(z.object({ id: z.uuid(), name: z.string(), kind: z.string() })),
  // Oldest first, the latest saved values for this card.
  valueHistory: z.array(
    z.object({
      value: z.number(),
      sourceLabel: z.string(),
      recordedAt: z.iso.datetime({ offset: true }),
    }),
  ),
  createdAt: z.iso.datetime({ offset: true }),
});
export type CardDetail = z.infer<typeof CardDetail>;

/** A value refresh or an edit: the card as it is now, and a note when the value was saved but its history was not. */
export const CardChange = z.object({ card: CardDetail, note: z.string().nullable() });

const optionalText = (max: number) => z.string().trim().max(max).nullable().optional();
const amount = z.number().min(0).max(100_000_000).nullable().optional();

/** Fields the collector may change; a field left out keeps its saved value. Verification is never editable. */
export const CardEdit = z.object({
  id: z.uuid(),
  player: z.string().trim().min(1).max(200).optional(),
  team: optionalText(200),
  year: z.number().int().min(1800).max(2100).nullable().optional(),
  manufacturer: optionalText(200),
  setName: optionalText(200),
  cardNumber: optionalText(60),
  condition: optionalText(200),
  gradingCompany: optionalText(60),
  grade: optionalText(60),
  certNumber: optionalText(60),
  category: z.enum(SCAN_SPORTS).nullable().optional(),
  purchasePrice: amount,
  estimatedValue: amount,
  notes: optionalText(4000),
  forTrade: z.boolean().optional(),
});
export type CardEdit = z.infer<typeof CardEdit>;

/**
 * What an edit does to the saved value. A typed amount that differs from the saved one becomes the collector's own
 * value ("user") and drops the old explanation; the same amount keeps its source and note; a blank clears the value.
 */
export function valueEdit(
  saved: number | null,
  typed: number | null | undefined,
): "keep" | "set" | "clear" {
  if (typed === undefined) return "keep";
  if (typed === null) return saved == null ? "keep" : "clear";
  return saved != null && Math.abs(saved - typed) < 0.005 ? "keep" : "set";
}

const usd = (value: number) => `$${Math.round(value).toLocaleString("en-US")}`;

/** The note saved with an eBay median, always saying these are asking prices. Same wording as the website. */
export function ebayNote(count: number, low: number, high: number): string {
  return `eBay asking price (not sold): median of ${count} active listings, range ${usd(low)}–${usd(high)}.`;
}
