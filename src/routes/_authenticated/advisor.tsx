import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { AppShell, Panel, TopBar } from "@/components/app-shell";
import { supabase } from "@/integrations/supabase/client";
import { cardsQuery, cardTitle, usd } from "@/lib/cards";
import { advise, type Action, type Advice } from "@/lib/advisor";
import { GRADING_FEE, PSA_VALUE_MAX_INSURED, type Inspection } from "@/lib/grading";

const signalsQuery = queryOptions({
  queryKey: ["advisor-signals"],
  queryFn: async () => {
    const [ins, val] = await Promise.all([
      supabase.from("card_inspections").select("card_id,result,created_at").order("created_at", { ascending: false }),
      supabase.from("valuations").select("card_id,value,source,recorded_at").eq("source", "ebay_asking").order("recorded_at", { ascending: false }),
    ]);
    if (ins.error) throw ins.error;
    if (val.error) throw val.error;
    const inspections: Record<string, Inspection> = {};
    for (const r of ins.data) inspections[r.card_id] ??= r.result as unknown as Inspection;
    const market: Record<string, number> = {};
    for (const r of val.data) market[r.card_id] ??= Number(r.value);
    return { inspections, market };
  },
});

export const Route = createFileRoute("/_authenticated/advisor")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Vault Advisor — Diamond Vault" },
    { name: "description", content: "Review sports card grading, selling and trading recommendations using estimates and PSA Value fees." },
    { property: "og:title", content: "Vault Advisor — Diamond Vault" },
    { property: "og:description", content: "Review sports card grading, selling and trading recommendations using estimates and PSA Value fees." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(cardsQuery), context.queryClient.ensureQueryData(signalsQuery)]),
  component: Advisor,
});

const TABS: { key: Action; label: string; color: string }[] = [
  { key: "grade", label: "Grade", color: "text-primary" },
  { key: "sell", label: "Sell", color: "text-primary" },
  { key: "trade", label: "Trade", color: "text-loss" },
  { key: "inspect", label: "Check first", color: "text-muted-foreground" },
];

function Advisor() {
  const { data: cards } = useSuspenseQuery(cardsQuery);
  const { data: s } = useSuspenseQuery(signalsQuery);
  const [tab, setTab] = useState<Action>("grade");
  const advice = useMemo(
    () => cards.map((c) => advise(c, s.inspections[c.id] ?? null, s.market[c.id] ?? null)).filter((a): a is Advice => !!a),
    [cards, s],
  );
  const byId = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);
  const list = advice.filter((a) => a.action === tab).sort((a, b) => (b.impact ?? 0) - (a.impact ?? 0));

  return (
    <AppShell header={<TopBar left="Vault Advisor" right={`${advice.length} picks`} />}>
      <div className="space-y-4 p-4">
        <p className="font-mono text-[11px] text-muted-foreground">
          Suggestions use AI value estimates, your pre-grade checks, eBay asking prices (not sold) and PSA Value at ${GRADING_FEE.toFixed(2)}/card (max insured value {usd(PSA_VALUE_MAX_INSURED)}). Shipping and other submission costs extra. Not financial advice.
        </p>
        <div className="grid grid-cols-4 gap-1 rounded-[10px] border border-border p-1">
          {TABS.map((t) => {
            const n = advice.filter((a) => a.action === t.key).length;
            return (
              <button key={t.key} onClick={() => { setTab(t.key); window.gtag?.("event", "advisor_tab_view", { tab: t.key }); }}
                className={`rounded-md py-2 font-mono text-[10px] uppercase tracking-wider ${tab === t.key ? "bg-surface text-foreground" : "text-muted-foreground"}`}>
                {t.label} <span className={t.color}>{n}</span>
              </button>
            );
          })}
        </div>
        {list.length === 0 ? (
          <Panel><p className="text-sm text-muted-foreground">No cards here right now. Add values, check eBay prices or run pre-grade checks to get more suggestions.</p></Panel>
        ) : (
          list.map((a) => {
            const c = byId.get(a.cardId);
            if (!c) return null;
            return (
              <Link key={a.cardId} to="/card/$id" params={{ id: a.cardId }} className="block">
                <Panel>
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                    <div className="min-w-0">
                      <div className="truncate font-medium">{c.player}</div>
                      <div className="truncate font-mono text-[10px] text-muted-foreground">{cardTitle(c)}</div>
                    </div>
                    <div className="shrink-0 text-right font-mono text-sm">{usd(c.estimated_value)}</div>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{a.reason}</p>
                  {a.impact != null && a.action !== "trade" && (
                    <div className="mt-2 font-mono text-[10px] uppercase tracking-wider text-primary">≈ +{usd(a.impact)} potential</div>
                  )}
                </Panel>
              </Link>
            );
          })
        )}
      </div>
    </AppShell>
  );
}
