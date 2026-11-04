export type Freshness = "fresh" | "stale" | "outdated";

export const FRESH_DAYS = 30;
export const OUTDATED_DAYS = 90;
const DAY = 86_400_000;

/** Fresh: valued within 30 days. Stale: 30–90 days. Outdated: over 90 days or never valued. */
export function freshnessOf(lastValuedAt: string | null | undefined, now = Date.now()): Freshness {
  if (!lastValuedAt) return "outdated";
  const age = (now - new Date(lastValuedAt).getTime()) / DAY;
  if (age <= FRESH_DAYS) return "fresh";
  if (age <= OUTDATED_DAYS) return "stale";
  return "outdated";
}

/** Latest valuation timestamp per card. */
export function lastValuedMap(vals: { card_id: string; recorded_at: string }[]) {
  const m = new Map<string, string>();
  for (const v of vals) {
    const prev = m.get(v.card_id);
    if (!prev || v.recorded_at > prev) m.set(v.card_id, v.recorded_at);
  }
  return m;
}

export const FRESHNESS_LABEL: Record<Freshness, string> = { fresh: "Fresh", stale: "Stale", outdated: "Outdated" };
export const FRESHNESS_CLASS: Record<Freshness, string> = {
  fresh: "bg-primary",
  stale: "bg-warning",
  outdated: "bg-destructive",
};
