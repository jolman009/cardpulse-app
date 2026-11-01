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
  notes: "Corner ding, comma, and \"quote\"",
  created_at: "2026-01-05T12:00:00Z",
} as Card;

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
    const lines = csv.split("\r\n");
    expect(lines.at(-1)).toBe("");
    expect(lines).toHaveLength(3);
    expect(lines[0]).toBe("Player,Team,Year,Set,Manufacturer,Card Number,Sport,Condition,Grading Company,Grade,Cert Number,Purchase Price,Estimated Value,Value Note,Verification,Notes,Added");
  });

  it("keeps the export on the same value fields the Vault shows", () => {
    expect(CARD_CSV_COLUMNS.map((c) => c.header)).toContain("Estimated Value");
    expect(CARD_CSV_COLUMNS.map((c) => c.header)).toContain("Purchase Price");
    expect(CARD_CSV_COLUMNS.map((c) => c.header)).toContain("Verification");
  });

  it("uses the verification label and leaves blank values empty, never null", () => {
    const csv = cardsToCsv([{ ...card, team: null, verification: "unverified" }]);
    const fields = csv.split("\r\n")[1].split(",");
    expect(fields[0]).toBe('"Bobbie, ""The Kid"" Robinson"');
    expect(fields[1]).toBe("");
    expect(fields[14]).toBe("Unverified");
    expect(csv).not.toContain("null");
    expect(csv).not.toContain("undefined");
  });
});
