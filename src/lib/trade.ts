/** Trade Desk math: pure and testable. Card values here are trade values for one deal; nothing is saved. */

export type TradeLine = { value: number | null };
export type TradeInput = { mine: TradeLine[]; theirs: TradeLine[]; cashMine: number | null; cashTheirs: number | null };
export type TradeVerdict = "empty" | "even" | "favor" | "short";
export type TradeSummary = {
  /** Everything you hand over: your cards plus cash you add. */
  give: number;
  /** Everything you receive: their cards plus cash they add. */
  get: number;
  /** get − give. Positive means the deal favors you. */
  diff: number;
  verdict: TradeVerdict;
  /** Smaller side as a percentage of the larger side; null when nothing is on the table. */
  balance: number | null;
  /** Cards on either side with no value entered; they count as $0. */
  unvalued: number;
};

const cents = (n: number) => Math.round(n * 100) / 100;
const amount = (n: number | null | undefined) => (typeof n === "number" && Number.isFinite(n) && n > 0 ? n : 0);
const sum = (lines: TradeLine[]) => lines.reduce((s, l) => s + amount(l.value), 0);

/** Reads a typed dollar amount. Blank, negative or non-numeric text is "no value". */
export function parseAmount(text: string): number | null {
  const t = text.replace(/[$,\s]/g, "");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? cents(n) : null;
}

export function summarizeTrade({ mine, theirs, cashMine, cashTheirs }: TradeInput): TradeSummary {
  const give = cents(sum(mine) + amount(cashMine));
  const get = cents(sum(theirs) + amount(cashTheirs));
  const diff = cents(get - give);
  const max = Math.max(give, get);
  const empty = mine.length === 0 && theirs.length === 0 && max === 0;
  return {
    give,
    get,
    diff,
    verdict: empty ? "empty" : diff === 0 ? "even" : diff > 0 ? "favor" : "short",
    balance: max === 0 ? null : Math.round((Math.min(give, get) / max) * 100),
    unvalued: [...mine, ...theirs].filter((l) => l.value == null).length,
  };
}

/** Cash that evens out the cards alone: the side with less card value adds the gap, the other adds nothing. */
export function cashToBalance(mine: TradeLine[], theirs: TradeLine[]): { cashMine: number; cashTheirs: number } {
  const gap = cents(sum(theirs) - sum(mine));
  return gap > 0 ? { cashMine: gap, cashTheirs: 0 } : { cashMine: 0, cashTheirs: cents(-gap) };
}

/** Dollars, with cents only when there are any. */
export const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }).format(n);
