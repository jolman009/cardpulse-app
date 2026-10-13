import type { CardInsert, Verification } from "@/lib/cards";
import { SPORTS, VERIFICATION_LABEL } from "@/lib/cards";

export type CardDraft = Omit<CardInsert, "user_id">;

const TEXT_FIELDS: [keyof CardDraft, string, string?][] = [
  ["player", "Player"],
  ["team", "Team"],
  ["year", "Year", "number"],
  ["manufacturer", "Manufacturer"],
  ["set_name", "Set"],
  ["card_number", "Card #"],
  ["condition", "Condition"],
  ["grading_company", "Grader"],
  ["grade", "Grade"],
  ["cert_number", "Cert #"],
  ["purchase_price", "Paid (USD)", "number"],
  ["estimated_value", "Est. value (USD)", "number"],
];

export function CardForm({ value, onChange }: { value: CardDraft; onChange: (v: CardDraft) => void }) {
  const set = (k: keyof CardDraft, raw: string, type?: string) =>
    onChange({ ...value, [k]: raw === "" ? null : type === "number" ? Number(raw) : raw });

  return (
    <div className="rounded-[10px] border border-border bg-surface">
      {TEXT_FIELDS.map(([k, label, type]) => (
        <label key={k} className="grid grid-cols-[110px_minmax(0,1fr)] items-center border-b border-border px-3 last:border-0">
          <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{label}</span>
          <input
            type={type ?? "text"}
            inputMode={type === "number" ? "decimal" : undefined}
            value={(value[k] as string | number | null | undefined) ?? ""}
            onChange={(e) => set(k, e.target.value, type)}
            className="h-11 bg-transparent text-right text-sm outline-none placeholder:text-muted-foreground/50"
            placeholder="—"
          />
        </label>
      ))}
      <label className="grid grid-cols-[110px_minmax(0,1fr)] items-center border-t border-border px-3">
        <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Sport</span>
        <select
          value={value.category ?? ""}
          onChange={(e) => onChange({ ...value, category: e.target.value || null })}
          className="h-11 bg-transparent text-right text-sm outline-none"
        >
          <option value="" className="bg-background">—</option>
          {SPORTS.map((v) => <option key={v} value={v} className="bg-background">{v}</option>)}
        </select>
      </label>
      <label className="grid grid-cols-[110px_minmax(0,1fr)] items-center border-t border-border px-3">
        <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Status</span>
        <select
          value={value.verification ?? "unverified"}
          onChange={(e) => onChange({ ...value, verification: e.target.value as Verification })}
          className="h-11 bg-transparent text-right text-sm outline-none"
        >
          {/* "Authenticated" is reserved for a trusted third-party source, not self-selectable */}
          {(["unverified", "user_reported", "graded"] as Verification[]).map((v) => (
            <option key={v} value={v} className="bg-background">{VERIFICATION_LABEL[v]}</option>
          ))}
          {value.verification === "authenticated" && <option value="authenticated" className="bg-background">Authenticated</option>}
        </select>
      </label>
      <textarea
        value={value.notes ?? ""}
        onChange={(e) => onChange({ ...value, notes: e.target.value || null })}
        placeholder="Notes / provenance"
        className="block min-h-20 w-full border-t border-border bg-transparent p-3 text-sm outline-none"
      />
    </div>
  );
}
