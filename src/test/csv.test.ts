import { describe, expect, it } from "vitest";
import { CARD_CSV_COLUMNS, cardsToCsv, escapeCsv, toCsv } from "@/lib/csv";
import type { Card } from "@/lib/cards";

const card = {
  player: 'Bobbie, "The Kid" Robinson',
  team: "Chicago White Sox",
  year: 1957,
  set_name: "Topps\nBaseball",
  manufacturer: "Topps",
  card_number: "20",
  category: "Baseball",
  condition: "NM-MT",
  grading_company: "PSA",
  grade: "8",
  cert_number: "12345",
  purchase_price: 100,
  estimated_value: 250.5,
  value_note: "AI estimate",
  verification: "graded",
  notes: 'Corner ding, comma, and "quote"',
  created_at: "2026-01-05T12:00:00Z",
} as Card;

/** Minimal RFC 4180 reader: proves the export round-trips through a real parser. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i] ?? "";
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cur += '"';
          i++;
        } else quoted = false;
      } else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cur);
      cur = "";
    } else if (ch === "\r" && text[i + 1] === "\n") {
      row.push(cur);
      rows.push(row);
      row = [];
      cur = "";
      i++;
    } else cur += ch;
  }
  if (cur !== "" || row.length) {
    row.push(cur);
    rows.push(row);
  }
  return rows;
}

describe("vault CSV export", () => {
  it("quotes only fields that need it and doubles inner quotes", () => {
    expect(escapeCsv("Boba Fett")).toBe("Boba Fett");
    expect(escapeCsv("a,b")).toBe('"a,b"');
    expect(escapeCsv('say "hi"')).toBe('"say ""hi"""');
    expect(escapeCsv("line\nbreak")).toBe('"line\nbreak"');
    expect(escapeCsv(null)).toBe("");
    expect(escapeCsv(0)).toBe("0");
  });

  it("writes a header row plus one row per card, CRLF terminated", () => {
    const csv = toCsv([card], CARD_CSV_COLUMNS);
    expect(csv.endsWith("\r\n")).toBe(true);
    expect(csv.split("\r\n").filter(Boolean)).toHaveLength(2);
  });

  it("keeps the export on the same value fields the Vault shows", () => {
    const headers = CARD_CSV_COLUMNS.map((c) => c.header);
    expect(headers).toContain("Estimated Value");
    expect(headers).toContain("Purchase Price");
    expect(headers).toContain("Verification");
  });

  it("round-trips commas, quotes and line breaks through a CSV reader", () => {
    const rows = parseCsv(cardsToCsv([card]));
    expect(rows).toHaveLength(2);
    expect(rows[0]).toEqual(CARD_CSV_COLUMNS.map((c) => c.header));
    expect(rows[1]?.[0]).toBe('Bobbie, "The Kid" Robinson');
    expect(rows[1]?.[3]).toBe("Topps\nBaseball");
    expect(rows[1]?.[15]).toBe('Corner ding, comma, and "quote"');
    expect(rows[1]?.[12]).toBe("250.5");
  });

  it("uses the verification label and leaves blank values empty, never null", () => {
    const rows = parseCsv(cardsToCsv([{ ...card, team: null, verification: "unverified" }]));
    expect(rows[1]?.[1]).toBe("");
    expect(rows[1]?.[14]).toBe("Unverified");
    const csv = cardsToCsv([{ ...card, team: null, verification: "unverified" }]);
    expect(csv).not.toContain("null");
    expect(csv).not.toContain("undefined");
  });
});
