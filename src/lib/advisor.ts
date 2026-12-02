import { GRADING_FEE, PSA_VALUE_MAX_INSURED, gradeVerdict, type Inspection } from "./grading";

export type AdvisorCard = {
  id: string;
  estimated_value: number | null;
  purchase_price: number | null;
  grading_company: string | null;
};
export type Action = "grade" | "inspect" | "sell" | "trade";
export type Advice = { cardId: string; action: Action; reason: string; impact: number | null };

export const INSPECT_MIN_VALUE = 50; // raw cards worth at least this deserve a pre-grade check
export const HOT = 1.15; // eBay asking ≥ 115% of estimate → market running hot
export const COLD = 0.85; // eBay asking ≤ 85% of estimate → market cooling
export const PROFIT = 0.5; // +50% over cost → take-profit candidate
export const LOSS = -0.3; // −30% vs cost → trade candidate

const $ = (n: number) => `$${Math.round(n).toLocaleString()}`;

/** One recommendation per card, or null to hold. Market = latest eBay asking median (not sold). */
export function advise(card: AdvisorCard, inspection: Inspection | null, market: number | null, fee = GRADING_FEE): Advice | null {
  const v = card.estimated_value;
  const raw = !card.grading_company;
  if (raw && inspection) {
    const g = gradeVerdict(inspection, fee);
    if (g.label === "Submit") return { cardId: card.id, action: "grade", reason: g.reason, impact: g.net };
    if (inspection.graded_value != null && inspection.graded_value > PSA_VALUE_MAX_INSURED)
      return { cardId: card.id, action: "inspect", reason: g.reason, impact: null };
  }
  if (v != null && v > 0 && market != null) {
    if (market >= v * HOT)
      return { cardId: card.id, action: "sell", reason: `eBay asking prices (${$(market)}) are well above your ${$(v)} estimate — the market is hot.`, impact: market - v };
    if (market <= v * COLD)
      return { cardId: card.id, action: "trade", reason: `eBay asking prices (${$(market)}) are below your ${$(v)} estimate — trade while its value holds.`, impact: v - market };
  }
  if (v != null && card.purchase_price != null && card.purchase_price > 0) {
    const r = (v - card.purchase_price) / card.purchase_price;
    if (r >= PROFIT) return { cardId: card.id, action: "sell", reason: `Up ${Math.round(r * 100)}% over what you paid — a good time to lock in profit.`, impact: v - card.purchase_price };
    if (r <= LOSS) return { cardId: card.id, action: "trade", reason: `Down ${Math.round(-r * 100)}% from what you paid — consider trading it toward a card you want.`, impact: null };
  }
  if (raw && !inspection && v != null && v >= INSPECT_MIN_VALUE)
    return { cardId: card.id, action: "inspect", reason: `Worth ${$(v)} raw — run a pre-grade check to see if the $${fee} fee pays off.`, impact: null };
  return null;
}
