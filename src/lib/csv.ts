import { VERIFICATION_LABEL, type Card } from "@/lib/cards";

export type CsvColumn<T> = {
  header: string;
  value: (row: T) => string | number | null | undefined;
};

/** RFC 4180 quoting: wrap when the value contains a comma, quote or line break; double inner quotes. */
export function escapeCsv(value: string | number | null | undefined): string {
  const s = value == null ? "" : String(value);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv<T>(rows: T[], columns: CsvColumn<T>[]): string {
  const lines = [columns.map((c) => escapeCsv(c.header)).join(",")];
  for (const row of rows) lines.push(columns.map((c) => escapeCsv(c.value(row))).join(","));
  return lines.join("\r\n") + "\r\n";
}

export const CARD_CSV_COLUMNS: CsvColumn<Card>[] = [
  { header: "Player", value: (c) => c.player },
  { header: "Team", value: (c) => c.team },
  { header: "Year", value: (c) => c.year },
  { header: "Set", value: (c) => c.set_name },
  { header: "Manufacturer", value: (c) => c.manufacturer },
  { header: "Card Number", value: (c) => c.card_number },
  { header: "Sport", value: (c) => c.category },
  { header: "Condition", value: (c) => c.condition },
  { header: "Grading Company", value: (c) => c.grading_company },
  { header: "Grade", value: (c) => c.grade },
  { header: "Cert Number", value: (c) => c.cert_number },
  { header: "Purchase Price", value: (c) => c.purchase_price },
  { header: "Estimated Value", value: (c) => c.estimated_value },
  { header: "Value Note", value: (c) => c.value_note },
  { header: "Verification", value: (c) => VERIFICATION_LABEL[c.verification] },
  { header: "Notes", value: (c) => c.notes },
  { header: "Added", value: (c) => c.created_at },
];

export const cardsToCsv = (cards: Card[]) => toCsv(cards, CARD_CSV_COLUMNS);
