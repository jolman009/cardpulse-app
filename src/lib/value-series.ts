/** One saved value for one card, oldest first. */
export interface ValuePoint {
  cardId: string;
  value: number;
}

/**
 * Replays value history into the collection's running total: each entry replaces its card's previous value.
 * Call `add` oldest first; `last(n)` returns the most recent `n` totals, rounded to cents.
 */
export function valueSeries() {
  const latest = new Map<string, number>();
  const totals: number[] = [];
  let total = 0;
  return {
    add(point: ValuePoint) {
      total += point.value - (latest.get(point.cardId) ?? 0);
      latest.set(point.cardId, point.value);
      totals.push(total);
    },
    last(count: number): number[] {
      return totals.slice(-count).map((value) => Math.round(value * 100) / 100);
    },
  };
}

const LABELS: Record<string, string> = {
  unverified: "Unverified",
  user_reported: "User reported",
  graded: "Graded",
  authenticated: "Authenticated",
};

/** The wording the website shows for a card's verification status. */
export function verificationLabel(verification: string | null | undefined): string {
  return LABELS[verification ?? ""] ?? "Unverified";
}

const SOURCES: Record<string, string> = {
  ai_estimate: "AI estimate",
  ebay_asking: "eBay asking price",
  user: "Your value",
};

/** Where a saved value came from. An unknown source is never passed off as a sale or an appraisal. */
export function valueSourceLabel(source: string | null | undefined): string {
  return SOURCES[source ?? ""] ?? "Estimate";
}
