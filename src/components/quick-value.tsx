import { useState } from "react";
import { createPortal } from "react-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { valueEdit } from "@/lib/api-schemas/card";
import { clearCardValue, saveCardValue } from "@/lib/card-value";
import { cardTitle, type Card } from "@/lib/cards";

const num = (s: string) => (s.trim() === "" ? null : Number(s));

export function QuickValue({ card, onClose }: { card: Card; onClose: () => void }) {
  const qc = useQueryClient();
  const [value, setValue] = useState(card.estimated_value?.toString() ?? "");
  const [cost, setCost] = useState(card.purchase_price?.toString() ?? "");
  const [company, setCompany] = useState(card.grading_company ?? "");
  const [grade, setGrade] = useState(card.grade ?? "");
  const [busy, setBusy] = useState(false);

  async function save() {
    const v = num(value), p = num(cost);
    if ((v != null && (isNaN(v) || v < 0)) || (p != null && (isNaN(p) || p < 0))) {
      toast.error("Enter amounts as positive numbers");
      return;
    }
    setBusy(true);
    const change = valueEdit(card.estimated_value == null ? null : Number(card.estimated_value), v);
    try {
      const { error } = await supabase
        .from("cards")
        .update({ purchase_price: p, grading_company: company.trim() || null, grade: grade.trim() || null })
        .eq("id", card.id);
      if (error) throw error;
      // The value and its history entry are saved together, or the value is cleared, in one step.
      if (change === "set" && v != null) await saveCardValue(supabase, card.id, v, "user", "Your value (entered by you).");
      if (change === "clear") await clearCardValue(supabase, card.id);
    } catch (e) {
      await qc.invalidateQueries();
      toast.error(e instanceof Error ? e.message : "Could not update this card");
      return;
    } finally {
      setBusy(false);
    }
    await qc.invalidateQueries();
    toast.success("Card updated");
    onClose();
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-background/80 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div role="dialog" aria-label="Quick value" className="w-full max-w-md rounded-t-2xl border border-border bg-surface p-4 sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="truncate text-[14px] font-semibold">{card.player || "Unknown"}</div>
        <div className="mb-3 truncate text-[11px] text-muted-foreground">{cardTitle(card)}</div>
        <div className="grid grid-cols-2 gap-3">
          <div><Label htmlFor="qv-value">Your value ($)</Label><Input id="qv-value" inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} /></div>
          <div><Label htmlFor="qv-cost">Purchase price ($)</Label><Input id="qv-cost" inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} /></div>
          <div><Label htmlFor="qv-co">Grader</Label><Input id="qv-co" placeholder="PSA, BGS…" value={company} onChange={(e) => setCompany(e.target.value)} /></div>
          <div><Label htmlFor="qv-grade">Grade</Label><Input id="qv-grade" placeholder="Raw" value={grade} onChange={(e) => setGrade(e.target.value)} /></div>
        </div>
        <p className="mt-2 font-mono text-[10px] text-muted-foreground">A changed value is saved as “Your value” on the card's chart.</p>
        <div className="mt-4 flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button className="flex-1" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save"}</Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
