import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Plus, Scale, Search, Trash2, X } from "lucide-react";
import { Panel } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { cardTitle, type Card } from "@/lib/cards";
import { cashToBalance, money, parseAmount, summarizeTrade } from "@/lib/trade";

type Row = { id: string; cardId?: string; name: string; detail: string; amount: string };
type Draft = { mine: Row[]; theirs: Row[]; cashMine: string; cashTheirs: string };

const EMPTY: Draft = { mine: [], theirs: [], cashMine: "", cashTheirs: "" };
// Keeps the deal while moving between tabs; a page reload starts a fresh desk. Nothing is saved to the Vault.
let remembered: Draft = EMPTY;

const text = (n: number) => (n > 0 ? String(n) : "");
const field = "h-10 w-full rounded-[10px] border border-border bg-background px-3 text-sm outline-hidden focus:border-primary";

export function TradeDesk({ cards }: { cards: Card[] }) {
  const [draft, setDraft] = useState<Draft>(remembered);
  const [picking, setPicking] = useState(false);
  const [name, setName] = useState("");
  const [value, setValue] = useState("");
  useEffect(() => { remembered = draft; }, [draft]);

  const lines = (rows: Row[]) => rows.map((r) => ({ value: parseAmount(r.amount) }));
  const s = summarizeTrade({ mine: lines(draft.mine), theirs: lines(draft.theirs), cashMine: parseAmount(draft.cashMine), cashTheirs: parseAmount(draft.cashTheirs) });
  const gap = Math.abs(s.diff);

  const edit = (side: "mine" | "theirs", id: string, amount: string) =>
    setDraft((d) => ({ ...d, [side]: d[side].map((r) => (r.id === id ? { ...r, amount } : r)) }));
  const remove = (side: "mine" | "theirs", id: string) => setDraft((d) => ({ ...d, [side]: d[side].filter((r) => r.id !== id) }));

  function addFromVault(picked: Card[]) {
    setDraft((d) => ({
      ...d,
      mine: [
        ...d.mine,
        ...picked.map((c) => ({
          id: crypto.randomUUID(),
          cardId: c.id,
          name: c.player || "Unknown",
          detail: cardTitle(c),
          amount: c.estimated_value == null ? "" : String(Number(c.estimated_value)),
        })),
      ],
    }));
    setPicking(false);
  }
  function addTheirs(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setDraft((d) => ({ ...d, theirs: [...d.theirs, { id: crypto.randomUUID(), name: name.trim(), detail: "Their card", amount: value.trim() }] }));
    setName("");
    setValue("");
  }
  function balance() {
    const cash = cashToBalance(lines(draft.mine), lines(draft.theirs));
    setDraft((d) => ({ ...d, cashMine: text(cash.cashMine), cashTheirs: text(cash.cashTheirs) }));
  }

  const headline =
    s.verdict === "empty" ? "Add cards to start" : s.verdict === "even" ? "Even trade" : s.verdict === "favor" ? `+${money(gap)} in your favor` : `${money(gap)} short for you`;
  const detail =
    s.verdict === "empty"
      ? "Put your cards on one side and theirs on the other."
      : s.verdict === "even"
        ? "Both sides are worth the same."
        : s.verdict === "favor"
          ? `You get ${money(gap)} more than you give.`
          : `You give ${money(gap)} more than you get.`;
  const tone = s.verdict === "favor" || s.verdict === "even" ? "text-primary" : s.verdict === "short" ? "text-loss" : "text-muted-foreground";
  const inDeal = new Set(draft.mine.map((r) => r.cardId));

  return (
    <div className="space-y-3 p-4">
      <div className="grid grid-cols-2 gap-3">
        <Panel>
          <div className="font-mono text-[10px] uppercase tracking-[0.15em] text-muted-foreground">You give</div>
          <div data-testid="give-total" className="mt-1 truncate text-[22px] font-bold">{money(s.give)}</div>
          <div className="font-mono text-[10px] text-muted-foreground">{draft.mine.length} card{draft.mine.length === 1 ? "" : "s"}</div>
        </Panel>
        <Panel>
          <div className="font-mono text-[10px] uppercase tracking-[0.15em] text-muted-foreground">You get</div>
          <div data-testid="get-total" className="mt-1 truncate text-[22px] font-bold">{money(s.get)}</div>
          <div className="font-mono text-[10px] text-muted-foreground">{draft.theirs.length} card{draft.theirs.length === 1 ? "" : "s"}</div>
        </Panel>
      </div>

      <Panel>
        <div className="font-mono text-[10px] uppercase tracking-[0.15em] text-muted-foreground">The spread</div>
        <div role="status" data-testid="spread" className={`mt-1 text-[22px] font-bold ${tone}`}>{headline}</div>
        <p className="text-[12px] text-muted-foreground">{detail}</p>
        {s.balance != null && (
          <div className="mt-3">
            <div className="h-1.5 overflow-hidden rounded-full bg-surface2">
              <div className="h-full rounded-full bg-primary" style={{ width: `${s.balance}%` }} />
            </div>
            <div className="mt-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{s.balance}% balanced</div>
          </div>
        )}
        {s.unvalued > 0 && (
          <p className="mt-2 font-mono text-[10px] text-warning">{s.unvalued} card{s.unvalued === 1 ? " has" : "s have"} no value and count{s.unvalued === 1 ? "s" : ""} as $0.</p>
        )}
        <Button variant="secondary" className="mt-3 w-full" disabled={s.verdict === "empty" || s.verdict === "even"} onClick={balance}>
          <Scale /> Balance with cash
        </Button>
      </Panel>

      <Side
        title="Your side"
        rows={draft.mine}
        empty="No cards from your Vault yet."
        onEdit={(id, a) => edit("mine", id, a)}
        onRemove={(id) => remove("mine", id)}
        cashLabel="Cash you add ($)"
        cash={draft.cashMine}
        onCash={(cashMine) => setDraft((d) => ({ ...d, cashMine }))}
      >
        <Button className="w-full" onClick={() => setPicking(true)}><Plus /> Add from Vault</Button>
      </Side>

      <Side
        title="Their side"
        rows={draft.theirs}
        empty="No cards from the other collector yet."
        onEdit={(id, a) => edit("theirs", id, a)}
        onRemove={(id) => remove("theirs", id)}
        cashLabel="Cash they add ($)"
        cash={draft.cashTheirs}
        onCash={(cashTheirs) => setDraft((d) => ({ ...d, cashTheirs }))}
      >
        <form onSubmit={addTheirs} className="grid grid-cols-[minmax(0,1fr)_5.5rem_auto] gap-2">
          <input aria-label="Their card" placeholder="Their card" value={name} onChange={(e) => setName(e.target.value)} className={field} />
          <input aria-label="Their card value ($)" placeholder="$" inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} className={`${field} text-right`} />
          <Button type="submit" size="icon" aria-label="Add their card" disabled={!name.trim()}><Plus /></Button>
        </form>
      </Side>

      <Button variant="secondary" className="w-full" disabled={s.verdict === "empty"} onClick={() => setDraft(EMPTY)}>Clear deal</Button>
      <p className="font-mono text-[10px] leading-relaxed text-muted-foreground">
        Your cards start at their saved Vault value — an AI estimate, eBay asking price or your own entry, not a sold price. Change any value for this deal; your Vault is not changed.
      </p>

      {picking && <VaultPicker cards={cards.filter((c) => !inDeal.has(c.id))} onClose={() => setPicking(false)} onAdd={addFromVault} />}
    </div>
  );
}

function Side(p: {
  title: string;
  rows: Row[];
  empty: string;
  onEdit: (id: string, amount: string) => void;
  onRemove: (id: string) => void;
  cashLabel: string;
  cash: string;
  onCash: (v: string) => void;
  children: React.ReactNode;
}) {
  return (
    <Panel>
      <section aria-label={p.title} className="space-y-3">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.15em]">{p.title}</h2>
        {p.rows.length === 0 ? (
          <p className="py-2 text-center font-mono text-[11px] text-muted-foreground">{p.empty}</p>
        ) : (
          <ul className="space-y-2">
            {p.rows.map((r) => (
              <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_5.5rem_auto] items-center gap-2">
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-semibold">{r.name}</div>
                  <div className="truncate text-[11px] text-muted-foreground">{r.detail}</div>
                </div>
                <input
                  aria-label={`Trade value for ${r.name} ($)`}
                  inputMode="decimal"
                  placeholder="$"
                  value={r.amount}
                  onChange={(e) => p.onEdit(r.id, e.target.value)}
                  className={`${field} text-right`}
                />
                <Button variant="secondary" size="icon" aria-label={`Remove ${r.name}`} onClick={() => p.onRemove(r.id)}><Trash2 /></Button>
              </li>
            ))}
          </ul>
        )}
        {p.children}
        <label className="grid grid-cols-[minmax(0,1fr)_5.5rem] items-center gap-2 border-t border-border pt-3">
          <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">{p.cashLabel}</span>
          <input inputMode="decimal" placeholder="0" value={p.cash} onChange={(e) => p.onCash(e.target.value)} className={`${field} text-right`} />
        </label>
      </section>
    </Panel>
  );
}

function VaultPicker({ cards, onClose, onAdd }: { cards: Card[]; onClose: () => void; onAdd: (cards: Card[]) => void }) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const anyForTrade = cards.some((c) => c.for_trade);
  const [onlyTrade, setOnlyTrade] = useState(false);
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    const pool = onlyTrade ? cards.filter((c) => c.for_trade) : cards;
    if (!t) return pool;
    return pool.filter((c) => [c.player, c.team, c.year, c.set_name, c.manufacturer, c.card_number].some((f) => String(f ?? "").toLowerCase().includes(t)));
  }, [cards, q, onlyTrade]);
  const toggle = (id: string) =>
    setSel((s) => {
      const n = new Set(s);
      if (!n.delete(id)) n.add(id);
      return n;
    });

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-background/80 backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-label="Add from Vault" className="flex max-h-[85vh] w-full max-w-md flex-col gap-3 rounded-t-[16px] border border-border bg-surface p-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="font-mono text-xs uppercase tracking-wider">Add from Vault</h2>
          <button aria-label="Close" onClick={onClose}><X className="size-4" /></button>
        </div>
        <label className="flex h-10 shrink-0 items-center gap-2 rounded-[10px] border border-border bg-background px-3">
          <Search className="size-4 text-muted-foreground" />
          <input aria-label="Search your Vault" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search player, team, year, set…" className="min-w-0 flex-1 bg-transparent text-sm outline-hidden" />
        </label>
        {anyForTrade && (
          <button aria-pressed={onlyTrade} onClick={() => setOnlyTrade((v) => !v)} className={`shrink-0 self-start rounded-full border px-3 py-1.5 font-mono text-[11px] uppercase ${onlyTrade ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground"}`}>
            For trade only
          </button>
        )}
        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto">
          {shown.length === 0 && <p className="py-6 text-center font-mono text-xs text-muted-foreground">{cards.length === 0 ? "No more Vault cards to add." : "No cards match."}</p>}
          {shown.map((c) => {
            const on = sel.has(c.id);
            return (
              <button
                key={c.id}
                aria-pressed={on}
                onClick={() => toggle(c.id)}
                className={`grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-[10px] border px-3 py-2 text-left ${on ? "border-primary" : "border-border"}`}
              >
                <span className={`grid size-5 place-items-center rounded-[6px] border ${on ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>{on && <Check className="size-3.5" />}</span>
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-semibold">{c.player || "Unknown"}</span>
                  <span className="block truncate text-[11px] text-muted-foreground">{cardTitle(c)}</span>
                </span>
                <span className="shrink-0 font-mono text-[12px]">{c.estimated_value == null ? "No value" : money(Number(c.estimated_value))}</span>
              </button>
            );
          })}
        </div>
        <Button disabled={sel.size === 0} onClick={() => onAdd(cards.filter((c) => sel.has(c.id)))}>
          {sel.size === 0 ? "Select cards" : `Add ${sel.size} card${sel.size === 1 ? "" : "s"}`}
        </Button>
      </div>
    </div>,
    document.body,
  );
}
