import type { Card } from "@/lib/cards";

export type ReportRow = { label: string; count: number; value: number };

export type PortfolioReport = {
  cardCount: number;
  /** Cards that have an estimated value; the rest count as $0 in every total. */
  valuedCount: number;
  totalValue: number;
  gradedCount: number;
  gradedValue: number;
  rawCount: number;
  rawValue: number;
  /** Cost figures only cover cards with a purchase price, so the gain is like-for-like. */
  costedCount: number;
  costBasis: number;
  costedValue: number;
  gain: number | null;
  bySport: ReportRow[];
  byGrade: ReportRow[];
  /** Every card, highest estimated value first; unvalued cards last. */
  holdings: Card[];
};

const num = (n: number | null | undefined) => Number(n ?? 0);
export const isGraded = (c: Pick<Card, "grading_company">) => !!c.grading_company?.trim();
export const gradeLabel = (c: Pick<Card, "grading_company" | "grade">) =>
  isGraded(c)
    ? [c.grading_company?.trim(), c.grade?.toString().trim()].filter(Boolean).join(" ")
    : "Raw";

function group(cards: Card[], key: (c: Card) => string): ReportRow[] {
  const m = new Map<string, ReportRow>();
  for (const c of cards) {
    const label = key(c);
    const row = m.get(label) ?? { label, count: 0, value: 0 };
    row.count += 1;
    row.value += num(c.estimated_value);
    m.set(label, row);
  }
  return [...m.values()].sort(
    (a, b) => b.value - a.value || b.count - a.count || a.label.localeCompare(b.label),
  );
}

export function buildPortfolioReport(cards: Card[]): PortfolioReport {
  const sum = (list: Card[]) => list.reduce((s, c) => s + num(c.estimated_value), 0);
  const graded = cards.filter(isGraded);
  const raw = cards.filter((c) => !isGraded(c));
  const costed = cards.filter((c) => c.purchase_price != null);
  const costBasis = costed.reduce((s, c) => s + num(c.purchase_price), 0);
  const costedValue = sum(costed);
  return {
    cardCount: cards.length,
    valuedCount: cards.filter((c) => c.estimated_value != null).length,
    totalValue: sum(cards),
    gradedCount: graded.length,
    gradedValue: sum(graded),
    rawCount: raw.length,
    rawValue: sum(raw),
    costedCount: costed.length,
    costBasis,
    costedValue,
    gain: costed.length ? costedValue - costBasis : null,
    bySport: group(cards, (c) => c.category?.trim() || "Other"),
    byGrade: group(cards, gradeLabel),
    holdings: [...cards].sort(
      (a, b) =>
        Number(b.estimated_value != null) - Number(a.estimated_value != null) ||
        num(b.estimated_value) - num(a.estimated_value) ||
        a.player.localeCompare(b.player),
    ),
  };
}

/** Keeps a table short: the first `max - 1` rows, with the remainder folded into one "Other" row. */
export function topRows(rows: ReportRow[], max: number): ReportRow[] {
  if (rows.length <= max) return rows;
  const rest = rows.slice(max - 1);
  return [
    ...rows.slice(0, max - 1),
    {
      label: `Other (${rest.length})`,
      count: rest.reduce((s, r) => s + r.count, 0),
      value: rest.reduce((s, r) => s + r.value, 0),
    },
  ];
}
