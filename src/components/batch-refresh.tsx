import { useState } from "react";
import { createPortal } from "react-dom";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { estimateValue } from "@/lib/ai.functions";
import { ebayAskingPrice } from "@/lib/ebay.functions";
import { saveCardValue } from "@/lib/card-value";
import { usd, type Card } from "@/lib/cards";

type Result = { card: Card; status: "pending" | "done" | "failed"; value?: number; note?: string; source?: "ebay_asking" | "ai"; error?: string; keep: boolean };

export function BatchRefresh({ cards, onClose }: { cards: Card[]; onClose: () => void }) {
  const ebay = useServerFn(ebayAskingPrice);
  const estimate = useServerFn(estimateValue);
  const qc = useQueryClient();
  const [rows, setRows] = useState<Result[]>(cards.map((card) => ({ card, status: "pending", keep: true })));
  const [phase, setPhase] = useState<"idle" | "running" | "review" | "saving">("idle");

  const update = (i: number, patch: Partial<Result>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  async function run() {
    setPhase("running");
    for (let i = 0; i < cards.length; i++) {
      const c = cards[i]!;
      try {
        let done = false;
        try {
          const r = await ebay({ data: { player: c.player, year: c.year, manufacturer: c.manufacturer, set_name: c.set_name, card_number: c.card_number, grading_company: c.grading_company, grade: c.grade } });
          if (r.median != null) {
            update(i, { status: "done", value: r.median, source: "ebay_asking", note: `eBay asking price (not sold): median of ${r.count} active listings, range ${usd(r.low)}–${usd(r.high)}.` });
            done = true;
          }
        } catch {
          /* fall back to AI */
        }
        if (!done) {
          const { player, team, year, manufacturer, set_name, card_number, condition, grading_company, grade } = c;
          const r = await estimate({ data: { player, team, year, manufacturer, set_name, card_number, condition, grading_company, grade } });
          if (r.estimated_value == null) throw new Error("No estimate");
          update(i, { status: "done", value: r.estimated_value, source: "ai", note: r.value_note });
        }
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Failed";
        update(i, { status: "failed", error: msg, keep: false });
        if (/credits|Too many/i.test(msg)) {
          toast.error(msg);
          break;
        }
      }
    }
    setPhase("review");
  }

  async function apply() {
    setPhase("saving");
    const chosen = rows.filter((r) => r.status === "done" && r.keep && r.value != null);
    let updated = 0;
    for (const r of chosen) {
      try {
        await saveCardValue(supabase, r.card.id, r.value!, r.source === "ebay_asking" ? "ebay_asking" : "ai_estimate", r.note ?? null);
        updated++;
      } catch {
        // This card keeps its old value and history; the rest still save.
      }
    }
    await qc.invalidateQueries();
    const failed = chosen.length - updated;
    if (updated > 0) toast.success(`Updated ${updated} card${updated === 1 ? "" : "s"}`);
    if (failed > 0) toast.error(`${failed} card${failed === 1 ? "" : "s"} could not be updated and kept ${failed === 1 ? "its" : "their"} old value`);
    onClose();
  }

  const kept = rows.filter((r) => r.status === "done" && r.keep).length;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-background/80 backdrop-blur-sm sm:items-center" role="dialog" aria-label="Refresh stale values">
      <div className="flex max-h-[90dvh] w-full max-w-md flex-col rounded-t-[14px] border border-border bg-surface p-4 sm:rounded-[14px]">
        <div className="label-mono">Batch refresh · {cards.length} cards</div>
        <p className="mt-1 text-xs text-muted-foreground">Checks eBay asking prices first, then falls back to an AI estimate. Review before saving.</p>
        <div className="mt-3 flex-1 space-y-1.5 overflow-y-auto">
          {rows.map((r, i) => {
            const old = r.card.estimated_value == null ? null : Number(r.card.estimated_value);
            return (
              <label key={r.card.id} className="flex items-center gap-2 rounded-[8px] border border-border bg-background px-2 py-1.5 text-[12px]">
                <input type="checkbox" disabled={r.status !== "done" || phase !== "review"} checked={r.keep && r.status === "done"} onChange={(e) => update(i, { keep: e.target.checked })} />
                <span className="min-w-0 flex-1 truncate">{r.card.player}</span>
                <span className="font-mono text-[10px] text-muted-foreground">{usd(old, true)}</span>
                <span className="font-mono text-[10px]">→</span>
                <span className={`w-20 text-right font-mono text-[11px] ${r.status === "failed" ? "text-destructive" : "text-primary"}`}>
                  {r.status === "pending" ? (phase === "running" ? "…" : "—") : r.status === "failed" ? "failed" : usd(r.value, true)}
                </span>
                <span className="w-9 font-mono text-[9px] uppercase text-muted-foreground">{r.source === "ebay_asking" ? "eBay" : r.source === "ai" ? "AI" : ""}</span>
              </label>
            );
          })}
        </div>
        <div className="mt-3 flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={onClose} disabled={phase === "running" || phase === "saving"}>Cancel</Button>
          {phase === "review" || phase === "saving" ? (
            <Button className="flex-1" onClick={apply} disabled={!kept || phase === "saving"}>Save {kept}</Button>
          ) : (
            <Button className="flex-1" onClick={run} disabled={phase === "running"}>{phase === "running" ? "Refreshing…" : "Start refresh"}</Button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
