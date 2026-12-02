import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { inspectCard } from "@/lib/inspect.functions";
import { GRADING_FEE, PSA_VALUE_MAX_INSURED, gradeVerdict, type Inspection } from "@/lib/grading";
import { usd } from "@/lib/cards";
import { Panel } from "@/components/app-shell";

const VERDICT_CLASS = { Submit: "border-primary text-primary", "Keep raw": "border-loss text-loss", "Inspect in person": "border-warning text-warning" } as const;

export function PreGrade({ cardId, title, frontUrl, backUrl }: { cardId: string; title: string; frontUrl?: string | null | undefined; backUrl?: string | null | undefined }) {
  const qc = useQueryClient();
  const inspect = useServerFn(inspectCard);
  const [busy, setBusy] = useState(false);
  const { data: latest } = useQuery({
    queryKey: ["inspection", cardId],
    queryFn: async () => {
      const { data, error } = await supabase.from("card_inspections").select("result, created_at").eq("card_id", cardId).order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const r = latest?.result as Inspection | undefined;

  async function run() {
    if (!frontUrl) return;
    setBusy(true);
    try {
      const result = await inspect({ data: { front: frontUrl, back: backUrl ?? null, card: title } });
      const { error } = await supabase.from("card_inspections").insert({ card_id: cardId, result });
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["inspection", cardId] });
      toast.success("Inspection complete");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Inspection failed");
    } finally {
      setBusy(false);
    }
  }

  const v = r ? gradeVerdict(r) : null;
  return (
    <Panel>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <div className="min-w-0">
          <div className="label-mono">Pre-grade inspector · Claude</div>
          {r && <div className="mt-1 text-2xl font-bold">PSA {r.grade_low === r.grade_high ? r.grade_low : `${r.grade_low}–${r.grade_high}`}</div>}
        </div>
        {v && <span className={`shrink-0 rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase ${VERDICT_CLASS[v.label]}`}>{v.label}</span>}
      </div>
      {r && v && (
        <>
          <div className="mt-3 space-y-2">
            {(Object.entries(r.subgrades) as [string, number][]).map(([k, n]) => (
              <div key={k} className="grid grid-cols-[72px_minmax(0,1fr)_32px] items-center gap-2 font-mono text-[10px] uppercase">
                <span className="text-muted-foreground">{k}</span>
                <div className="h-1.5 rounded-full bg-surface2"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, n * 10)}%` }} /></div>
                <span className="text-right">{n}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 font-mono text-[10px] text-muted-foreground">
            Centering front {r.centering.front_lr} L/R · {r.centering.front_tb} T/B
            {r.centering.back_lr && ` · back ${r.centering.back_lr} / ${r.centering.back_tb}`}
          </p>
          {r.flaws.length > 0 && (
            <ul className="mt-2 list-disc space-y-0.5 pl-4 text-xs text-muted-foreground">{r.flaws.map((f, i) => <li key={i}>{f}</li>)}</ul>
          )}
          <p className="mt-2 text-sm">{r.summary}</p>
          <div className="mt-3 rounded-[8px] border border-border p-2.5 font-mono text-[10px] text-muted-foreground">
            Raw {usd(r.raw_value)} → graded {usd(r.graded_value)}. {v.reason}
          </div>
          <p className="mt-2 font-mono text-[10px] text-muted-foreground">
            AI opinion from photos ({Math.round(r.confidence * 100)}% confident){latest && ` · ${new Date(latest.created_at).toLocaleDateString()}`}. Not a real grade; values are AI estimates.
          </p>
        </>
      )}
      <p className="mt-2 font-mono text-[10px] text-muted-foreground">
        PSA Value: ${GRADING_FEE.toFixed(2)}/card · max insured value {usd(PSA_VALUE_MAX_INSURED)}. Shipping and other submission costs extra.
      </p>
      {!frontUrl && <p className="mt-2 text-xs text-muted-foreground">Add a front photo to inspect this card.</p>}
      <button disabled={busy || !frontUrl} onClick={run} className="mt-3 h-10 w-full rounded-[8px] border border-primary/50 font-mono text-[11px] uppercase tracking-wider text-primary disabled:opacity-40">
        {busy ? "Claude is inspecting… (up to a minute)" : r ? "Re-inspect condition" : "Inspect condition"}
      </button>
    </Panel>
  );
}
