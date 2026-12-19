import { money } from "./money";

/** How the current value compares with what was paid, e.g. "+$12.00 (+40.0%) on $30.00 paid". Null when either is missing. */
export function gainLine(value: number | null, paid: number | null): { text: string; up: boolean } | null {
  if (value == null || paid == null) return null;
  const change = Math.round((value - paid) * 100) / 100;
  const sign = change < 0 ? "-" : "+";
  const percent = paid > 0 ? ` (${sign}${Math.abs((change / paid) * 100).toFixed(1)}%)` : "";
  return { text: `${sign}${money(Math.abs(change))}${percent} on ${money(paid)} paid`, up: change >= 0 };
}

/** "1981 Topps · #216": year and set, then the card number. */
export function setLine(card: { year: number | null; setName: string | null; manufacturer: string | null; cardNumber: string | null }): string {
  const set = [card.year, card.setName || card.manufacturer].filter(Boolean).join(" ") || "Unknown set";
  return card.cardNumber ? `${set} · #${card.cardNumber}` : set;
}
