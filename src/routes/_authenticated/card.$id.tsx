import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AppShell, Panel, TopBar } from "@/components/app-shell";
import { CardForm, type CardDraft } from "@/components/card-form";
import { estimateValue } from "@/lib/ai.functions";
import { clearCardValue, saveCardValue } from "@/lib/card-value";
import { valueEdit } from "@/lib/api-schemas/card";
import { cardQuery, cardTitle, usd, useSignedUrl, valuationsQuery, VERIFICATION_LABEL } from "@/lib/cards";
import { ebayAskingPrice } from "@/lib/ebay.functions";
import { ShareSlab } from "@/components/share-slab";
import { Share2 } from "lucide-react";
import { PreGrade } from "@/components/pre-grade";
import { setForTrade } from "@/lib/showcase";

const SOURCE_LABEL: Record<string, string> = { ai_estimate: "AI estimate", ebay_asking: "eBay asking price", user: "Your value" };
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/card/$id")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Card detail — CardPulse" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "description", content: "Card details, verification status and estimated value history." },
      { property: "og:title", content: "Card detail — CardPulse" },
      { property: "og:description", content: "Sports card details and value history." },
    ],
  }),
  loader: async ({ context, params }) => {
    const c = await context.queryClient.ensureQueryData(cardQuery(params.id));
    if (!c) throw notFound();
    await context.queryClient.ensureQueryData(valuationsQuery(params.id));
  },
  notFoundComponent: () => (
    <div className="grid min-h-screen place-items-center bg-background text-sm text-muted-foreground">
      <Link to="/vault">Card not found — back to vault</Link>
    </div>
  ),
  errorComponent: ({ error }) => <div className="p-6 text-sm text-destructive">{(error as Error).message}</div>,
  component: Detail,
});

const RANGES = { "30D": 30, "90D": 90, "1Y": 365, All: Infinity } as const;

function Detail() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const estimate = useServerFn(estimateValue);
  const ebay = useServerFn(ebayAskingPrice);
  const { data: card } = useSuspenseQuery(cardQuery(id));
  const { data: vals } = useSuspenseQuery(valuationsQuery(id));
  const { data: frontUrl } = useSignedUrl(card?.front_path);
  const { data: backUrl } = useSignedUrl(card?.back_path);
  const [range, setRange] = useState<keyof typeof RANGES>("All");
  const [editing, setEditing] = useState<CardDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [comps, setComps] = useState<Awaited<ReturnType<typeof ebayAskingPrice>> | null>(null);

  const points = useMemo(() => {
    const cutoff = Date.now() - RANGES[range] * 864e5;
    return vals
      .filter((v) => new Date(v.recorded_at).getTime() >= cutoff)
      .map((v) => ({ t: new Date(v.recorded_at).toLocaleDateString("en-US", { month: "short", day: "numeric" }), v: Number(v.value) }));
  }, [vals, range]);

  if (!card) return null;
  const value = card.estimated_value == null ? null : Number(card.estimated_value);
  const paid = card.purchase_price == null ? null : Number(card.purchase_price);
  const first = vals[0] ? Number(vals[0].value) : null;
  const change = first && value ? ((value - first) / first) * 100 : null;

  async function refresh() {
    if (!card) return;
    setBusy(true);
    try {
      const { player, team, year, manufacturer, set_name, card_number, condition, grading_company, grade } = card;
      const r = await estimate({ data: { player, team, year, manufacturer, set_name, card_number, condition, grading_company, grade } });
      if (r.estimated_value == null) throw new Error("No estimate available for this card");
      await saveCardValue(supabase, card.id, r.estimated_value, "ai_estimate", r.value_note);
      await qc.invalidateQueries();
      toast.success("Estimate updated");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Estimate failed");
    } finally {
      setBusy(false);
    }
  }

  async function checkEbay() {
    if (!card) return;
    setBusy(true);
    try {
      const { player, year, manufacturer, set_name, card_number, grading_company, grade } = card;
      const r = await ebay({ data: { player, year, manufacturer, set_name, card_number, grading_company, grade } });
      setComps(r);
      if (r.median == null) throw new Error("No matching eBay listings found");
      const note = `eBay asking price (not sold): median of ${r.count} active listings, range ${usd(r.low)}–${usd(r.high)}.`;
      await saveCardValue(supabase, card.id, r.median, "ebay_asking", note);
      await qc.invalidateQueries();
      toast.success(`eBay median asking price: ${usd(r.median)}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "eBay lookup failed");
    } finally {
      setBusy(false);
    }
  }

  async function toggleTrade() {
    if (!card) return;
    const on = !card.for_trade;
    setBusy(true);
    try {
      await setForTrade([card.id], on);
      await qc.invalidateQueries({ queryKey: ["cards"] });
      toast.success(on ? "Marked for trade" : "No longer for trade");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not update this card");
    } finally {
      setBusy(false);
    }
  }

  async function saveEdit() {
    if (!editing || !card) return;
    setBusy(true);
    // Details save on their own; the value is saved together with its history entry, or cleared, in one step.
    const { estimated_value: typed, value_note: _note, ...details } = editing;
    const change = valueEdit(value, typed == null ? null : Number(typed));
    try {
      const { error } = await supabase.from("cards").update(details).eq("id", card.id);
      if (error) throw error;
      // A typed amount is the collector's own value, so the earlier AI or eBay explanation no longer applies.
      if (change === "set") await saveCardValue(supabase, card.id, Number(typed), "user", null);
      if (change === "clear") await clearCardValue(supabase, card.id);
    } catch (e) {
      await qc.invalidateQueries();
      toast.error(e instanceof Error ? e.message : "Could not save this card");
      return;
    } finally {
      setBusy(false);
    }
    await qc.invalidateQueries();
    setEditing(null);
    toast.success("Saved");
  }

  async function remove() {
    if (!card || !confirm("Delete this card from your vault?")) return;
    const paths = [card.front_path, card.back_path].filter(Boolean) as string[];
    if (paths.length) await supabase.storage.from("card-photos").remove(paths);
    await supabase.from("cards").delete().eq("id", card.id);
    await qc.invalidateQueries();
    navigate({ to: "/vault" });
  }

  return (
    <AppShell
      header={
        <TopBar
          left={<Link to="/vault">← Vault // detail</Link>}
          right={
            <span className="flex items-center gap-2">
              <span className="truncate">{VERIFICATION_LABEL[card.verification]}</span>
              <button
                onClick={() => setSharing(true)}
                aria-label="Share showcase slab"
                className="flex shrink-0 items-center gap-1.5 rounded-full border border-primary/50 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-primary"
              >
                <Share2 className="size-3" /> Share
              </button>
            </span>
          }
        />
      }
    >
      <div className="space-y-4 px-4 pt-5 pb-4 animate-rise">
        <div>
          <p className="label-mono">{cardTitle(card)}{card.card_number ? ` · #${card.card_number}` : ""}</p>
          <h1 className="mt-1 text-[28px] font-bold leading-tight tracking-tight">{card.player || "Unknown player"}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase">
            <span className={`rounded-full border px-2.5 py-1 ${card.verification === "authenticated" ? "border-primary text-primary" : "border-border text-muted-foreground"}`}>
              {VERIFICATION_LABEL[card.verification]}
            </span>
            {card.grade && <span className="text-muted-foreground">{card.grading_company} {card.grade}</span>}
            {card.team && <span className="text-muted-foreground">{card.team}</span>}
          </div>
        </div>

        {(frontUrl || backUrl) && (
          <div className="grid grid-cols-2 gap-2">
            {[frontUrl, backUrl].map((u, i) => u ? (
              <img key={i} src={u} alt={i ? "Back" : "Front"} className="aspect-[5/7] w-full rounded-[10px] border border-border object-cover" />
            ) : <div key={i} className="aspect-[5/7] rounded-[10px] border border-dashed border-border" />)}
          </div>
        )}

        <Panel>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
            <div>
              <div className="label-mono">Current · {SOURCE_LABEL[vals[vals.length - 1]?.source ?? "ai_estimate"] ?? "Estimate"}</div>
              <div className="mt-1 text-[32px] font-bold leading-none">{usd(value)}</div>
            </div>
            {change != null && (
              <span className={`font-mono text-sm ${change >= 0 ? "text-primary" : "text-loss"}`}>
                {change >= 0 ? "▲" : "▼"} {Math.abs(change).toFixed(1)}%
              </span>
            )}
          </div>
          <div className="mt-4 flex gap-2 font-mono text-[11px]">
            {(Object.keys(RANGES) as (keyof typeof RANGES)[]).map((r) => (
              <button key={r} onClick={() => setRange(r)} className={`rounded-full border px-3 py-1 ${range === r ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground"}`}>
                {r}
              </button>
            ))}
          </div>
          <div className="mt-3 h-36">
            {points.length < 2 ? (
              <div className="grid h-full place-items-center rounded-[8px] bg-surface2 px-4 text-center font-mono text-[10px] text-muted-foreground">
                Refresh the estimate over time to build a value history.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={points}>
                  <defs>
                    <linearGradient id="g" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="t" tick={{ fontSize: 9, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                  <YAxis hide domain={["auto", "auto"]} />
                  <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", fontSize: 11 }} formatter={(v: number) => usd(v)} />
                  <Area type="monotone" dataKey="v" stroke="var(--primary)" strokeWidth={2} fill="url(#g)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
          <p className="mt-2 font-mono text-[10px] text-muted-foreground">
            {card.value_note ??
              (vals[vals.length - 1]?.source === "user" && value != null
                ? "Your value (entered by you)."
                : "AI estimate based on general market knowledge — not sold-listing data.")}
          </p>
          {paid != null && value != null && (
            <p className="mt-1 font-mono text-[10px] text-muted-foreground">
              Paid {usd(paid)} · <span className={value - paid >= 0 ? "text-primary" : "text-loss"}>{value - paid >= 0 ? "+" : ""}{usd(value - paid)}</span>
            </p>
          )}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button disabled={busy} onClick={checkEbay} className="h-10 rounded-[8px] bg-primary font-mono text-[11px] uppercase tracking-wider text-primary-foreground disabled:opacity-40">
              {busy ? "Working…" : "Check eBay prices"}
            </button>
            <button disabled={busy} onClick={refresh} className="h-10 rounded-[8px] border border-primary/50 font-mono text-[11px] uppercase tracking-wider text-primary disabled:opacity-40">
              {busy ? "Working…" : "AI estimate"}
            </button>
          </div>
          {comps && (
            <div className="mt-3 rounded-[8px] border border-border p-3">
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-mono text-[10px] uppercase tracking-wider text-primary">Active eBay comps · asking, not sold</p>
                <a href={comps.searchUrl} target="_blank" rel="noopener noreferrer" className="shrink-0 font-mono text-[10px] text-muted-foreground underline">All {comps.count} ↗</a>
              </div>
              <p className="mt-1 font-mono text-[10px] text-muted-foreground">Search: “{comps.query}”{comps.median != null && ` · median ${usd(comps.median)} · range ${usd(comps.low)}–${usd(comps.high)}`}</p>
              {comps.comps.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">No matching listings right now.</p>
              ) : (
                <ul className="mt-2 divide-y divide-border">
                  {comps.comps.map((c, i) => (
                    <li key={i} className="flex items-center gap-3 py-2">
                      {c.image ? <img src={c.image} alt="" className="h-14 w-10 shrink-0 rounded object-cover" loading="lazy" /> : <div className="h-14 w-10 shrink-0 rounded bg-muted" />}
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-xs">{c.title}</p>
                        {c.condition && <p className="font-mono text-[10px] text-muted-foreground">{c.condition}</p>}
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="font-mono text-sm">{usd(c.price)}</p>
                        {c.url && <a href={c.url} target="_blank" rel="noopener noreferrer" className="font-mono text-[10px] text-primary underline">View ↗</a>}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          <button onClick={() => setSharing(true)} className="mt-2 h-10 w-full rounded-[8px] border border-border font-mono text-[11px] uppercase tracking-wider">
            Share showcase slab
          </button>
          {sharing && <ShareSlab card={card} photoUrl={frontUrl} onClose={() => setSharing(false)} />}
        </Panel>

        {!editing && (
          <Panel>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
              <div className="min-w-0">
                <div className="text-sm font-semibold">For trade</div>
                <p className="text-[12px] text-muted-foreground">{card.for_trade ? "Shown in your Showcase without what you paid or your notes." : "Turn on to show this card in your Showcase."}</p>
              </div>
              <button
                role="switch"
                aria-checked={card.for_trade}
                aria-label="For trade"
                disabled={busy}
                onClick={toggleTrade}
                className={`relative h-7 w-12 shrink-0 rounded-full border transition-colors disabled:opacity-40 ${card.for_trade ? "border-primary bg-primary" : "border-border bg-surface2"}`}
              >
                <span className={`absolute top-0.5 size-[22px] rounded-full bg-background transition-all ${card.for_trade ? "left-[22px]" : "left-0.5"}`} />
              </button>
            </div>
          </Panel>
        )}

        <PreGrade cardId={card.id} title={`${card.player} ${cardTitle(card)}${card.card_number ? ` #${card.card_number}` : ""}`} frontUrl={frontUrl} backUrl={backUrl} />

        {editing ? (
          <>
            <CardForm value={editing} onChange={setEditing} />
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => setEditing(null)} className="h-11 rounded-[10px] border border-border bg-surface text-sm font-semibold">Cancel</button>
              <button disabled={busy} onClick={saveEdit} className="h-11 rounded-[10px] bg-primary text-sm font-semibold text-primary-foreground">Save</button>
            </div>
          </>
        ) : (
          <>
            <div className="rounded-[10px] border border-border bg-surface">
              {[
                ["Set", card.set_name], ["Manufacturer", card.manufacturer], ["Year", card.year], ["Condition", card.condition],
                ["Grading", card.grade ? `${card.grading_company ?? ""} ${card.grade}` : null], ["Cert #", card.cert_number],
                ["Category", card.category], ["Paid", paid != null ? usd(paid) : null],
              ].map(([k, v]) => (
                <div key={k as string} className="flex items-center justify-between border-b border-border px-3 py-2.5 last:border-0">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{k}</span>
                  <span className="text-sm">{(v as string | number | null) ?? "—"}</span>
                </div>
              ))}
              {card.notes && <p className="border-t border-border p-3 text-sm text-muted-foreground">{card.notes}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={remove} className="h-11 rounded-[10px] border border-loss/50 text-sm font-semibold text-loss">Delete</button>
              <button
                onClick={() => {
                  const { id: _i, user_id: _u, created_at: _c, updated_at: _up, ...rest } = card;
                  setEditing(rest);
                }}
                className="h-11 rounded-[10px] border border-border bg-surface text-sm font-semibold"
              >
                Edit
              </button>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
