import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AppShell, Panel, TopBar } from "@/components/app-shell";
import { allValuationsQuery, cardsQuery, cardTitle, usd } from "@/lib/cards";
import { PortfolioReportPanel } from "@/components/portfolio-report";

export const Route = createFileRoute("/_authenticated/analytics")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Analytics — CardPulse" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "description", content: "Explore your collection's value, trends and breakdowns over time." },
      { property: "og:title", content: "Analytics — CardPulse" },
      { property: "og:description", content: "Charts of your sports card collection value over time." },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(cardsQuery), context.queryClient.ensureQueryData(allValuationsQuery)]),
  component: Analytics,
});

const RANGES = { "7D": 7, "30D": 30, "90D": 90, ALL: 0 } as const;
const GROUPS = { player: "Player", year: "Year", team: "Team", category: "Category" } as const;
const DAY = 86400000;
const axis = { fontSize: 10, fontFamily: "IBM Plex Mono", fill: "var(--muted-foreground)" };
const tip = {
  contentStyle: { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 11, fontFamily: "IBM Plex Mono" },
  labelStyle: { color: "var(--muted-foreground)" },
};

function Analytics() {
  const { data: cards } = useSuspenseQuery(cardsQuery);
  const { data: vals } = useSuspenseQuery(allValuationsQuery);
  const [range, setRange] = useState<keyof typeof RANGES>("30D");
  const [group, setGroup] = useState<keyof typeof GROUPS>("player");

  const { series, change, movers } = useMemo(() => {
    const sorted = [...vals].sort((a, b) => +new Date(a.recorded_at) - +new Date(b.recorded_at));
    const days = RANGES[range];
    const now = Date.now();
    const start = days ? now - days * DAY : sorted.length ? +new Date(sorted[0]!.recorded_at) : now;
    // running portfolio total at each event
    const latest = new Map<string, number>();
    const points: { t: number; total: number }[] = [];
    let baseline: number | null = null;
    for (const v of sorted) {
      latest.set(v.card_id, Number(v.value));
      const total = [...latest.values()].reduce((a, b) => a + b, 0);
      const t = +new Date(v.recorded_at);
      if (t < start) baseline = total;
      else points.push({ t, total });
    }
    const first = baseline ?? points[0]?.total ?? 0;
    const pts = baseline != null ? [{ t: start, total: baseline }, ...points] : points;
    const last = pts.length ? pts[pts.length - 1]!.total : 0;
    if (pts.length === 1) pts.push({ t: now, total: last });

    // per-card movers in range
    const per = new Map<string, { first: number; last: number }>();
    for (const v of sorted) {
      const e = per.get(v.card_id);
      const val = Number(v.value);
      if (!e) per.set(v.card_id, { first: val, last: val });
      else {
        e.last = val;
      }
    }
    // recompute first-in-range properly
    const firstIn = new Map<string, number>();
    const before = new Map<string, number>();
    for (const v of sorted) {
      const t = +new Date(v.recorded_at);
      if (t < start) before.set(v.card_id, Number(v.value));
      else if (!firstIn.has(v.card_id)) firstIn.set(v.card_id, Number(v.value));
    }
    const mv = cards
      .map((c) => {
        const base = before.get(c.id) ?? firstIn.get(c.id);
        const cur = per.get(c.id)?.last;
        if (base == null || cur == null) return null;
        return { card: c, delta: cur - base, pct: base ? ((cur - base) / base) * 100 : 0 };
      })
      .filter((x): x is NonNullable<typeof x> => !!x && x.delta !== 0)
      .sort((a, b) => b.delta - a.delta);

    return {
      series: pts.map((p) => ({ date: new Date(p.t).toLocaleDateString("en-US", { month: "short", day: "numeric" }), total: Math.round(p.total) })),
      change: { abs: last - first, pct: first ? ((last - first) / first) * 100 : 0, has: pts.length > 1 },
      movers: mv,
    };
  }, [vals, cards, range]);

  const total = cards.reduce((s, c) => s + Number(c.estimated_value ?? 0), 0);
  const invested = cards.reduce((s, c) => s + Number(c.purchase_price ?? 0), 0);
  const costed = cards.filter((c) => c.purchase_price != null);
  const costedValue = costed.reduce((s, c) => s + Number(c.estimated_value ?? 0), 0);
  const costBasis = costed.reduce((s, c) => s + Number(c.purchase_price ?? 0), 0);
  const roi = costBasis ? ((costedValue - costBasis) / costBasis) * 100 : null;

  const breakdown = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of cards) {
      const k = String(c[group] ?? "Unknown");
      m.set(k, (m.get(k) ?? 0) + Number(c.estimated_value ?? 0));
    }
    const rows = [...m.entries()].map(([name, value]) => ({ name, value: Math.round(value) }));
    return group === "year" ? rows.sort((a, b) => a.name.localeCompare(b.name)) : rows.sort((a, b) => b.value - a.value).slice(0, 8);
  }, [cards, group]);

  const up = change.abs >= 0;
  const chip = (active: boolean) =>
    `rounded-[6px] border px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider ${active ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground"}`;

  return (
    <AppShell header={<TopBar left="Analytics" right={`${cards.length} cards`} sub={<span>Values are <span className="text-primary">AI estimates</span>, not appraisals</span>} />}>
      <div className="space-y-4 px-4 pt-5 pb-4 animate-rise">
        <Panel>
          <div className="label-mono">Collection value · AI estimate</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-[34px] font-bold leading-none tracking-tight">{usd(total)}</span>
            {change.has && (
              <span className={`font-mono text-[12px] ${up ? "text-primary" : "text-loss"}`}>
                {up ? "+" : "−"}{usd(Math.abs(change.abs))} ({up ? "+" : "−"}{Math.abs(change.pct).toFixed(1)}%)
              </span>
            )}
          </div>
          <div className="mt-3 flex gap-1.5">
            {(Object.keys(RANGES) as (keyof typeof RANGES)[]).map((r) => (
              <button key={r} onClick={() => setRange(r)} className={chip(r === range)}>{r}</button>
            ))}
          </div>
          <div className="mt-3 h-[190px]">
            {series.length < 2 ? (
              <div className="grid h-full place-items-center text-center font-mono text-[11px] text-muted-foreground">
                Not enough value history in this range yet.<br />Re-estimate cards over time to build a trend.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={series} margin={{ top: 6, right: 4, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="pv" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="2 4" vertical={false} />
                  <XAxis dataKey="date" tick={axis} tickLine={false} axisLine={false} minTickGap={24} />
                  <YAxis tick={axis} tickLine={false} axisLine={false} width={44} domain={["auto", "auto"]} tickFormatter={(v) => usd(v, true)} />
                  <Tooltip {...tip} formatter={(v: number) => [usd(v), "Value"]} />
                  <Area type="monotone" dataKey="total" stroke="var(--primary)" strokeWidth={2} fill="url(#pv)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </Panel>

        <div className="grid grid-cols-2 gap-2">
          <Panel className="p-3">
            <div className="label-mono">Invested</div>
            <div className="mt-1 text-[20px] font-bold">{usd(invested)}</div>
            <div className="font-mono text-[10px] text-muted-foreground">{costed.length} of {cards.length} priced</div>
          </Panel>
          <Panel className="p-3">
            <div className="label-mono">Return on cost</div>
            <div className={`mt-1 text-[20px] font-bold ${roi == null ? "" : roi >= 0 ? "text-primary" : "text-loss"}`}>
              {roi == null ? "—" : `${roi >= 0 ? "+" : "−"}${Math.abs(roi).toFixed(1)}%`}
            </div>
            <div className="font-mono text-[10px] text-muted-foreground">on cards with a cost</div>
          </Panel>
        </div>

        <Panel>
          <div className="label-mono">Value by</div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {(Object.keys(GROUPS) as (keyof typeof GROUPS)[]).map((g) => (
              <button key={g} onClick={() => setGroup(g)} className={chip(g === group)}>{GROUPS[g]}</button>
            ))}
          </div>
          <div className="mt-3" style={{ height: Math.max(120, breakdown.length * 30 + 20) }}>
            {breakdown.length === 0 ? (
              <div className="grid h-full place-items-center font-mono text-[11px] text-muted-foreground">No cards yet</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={breakdown} layout="vertical" margin={{ top: 0, right: 8, left: 0, bottom: 0 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" tick={axis} tickLine={false} axisLine={false} width={84} interval={0} />
                  <Tooltip {...tip} cursor={{ fill: "var(--surface2)" }} formatter={(v: number) => [usd(v), "Value"]} />
                  <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                    {breakdown.map((_, i) => (
                      <Cell key={i} fill="var(--primary)" fillOpacity={Math.max(0.35, 1 - i * 0.08)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Panel>

        <Panel>
          <div className="label-mono">Biggest movers · {range}</div>
          {movers.length === 0 ? (
            <p className="mt-2 font-mono text-[11px] text-muted-foreground">No value changes in this range.</p>
          ) : (
            <div className="mt-2 space-y-1.5">
              {[...movers.slice(0, 3), ...movers.slice(-3).filter((m) => m.delta < 0)]
                .filter((m, i, a) => a.findIndex((x) => x.card.id === m.card.id) === i)
                .map((m) => (
                  <Link key={m.card.id} to="/card/$id" params={{ id: m.card.id }} className="flex items-center justify-between gap-3 rounded-[8px] bg-surface2 px-3 py-2">
                    <div className="min-w-0">
                      <div className="truncate text-[12px] font-medium">{m.card.player}</div>
                      <div className="truncate font-mono text-[10px] text-muted-foreground">{cardTitle(m.card)}</div>
                    </div>
                    <div className={`shrink-0 text-right font-mono text-[12px] ${m.delta >= 0 ? "text-primary" : "text-loss"}`}>
                      {m.delta >= 0 ? "+" : "−"}{usd(Math.abs(m.delta))}
                      <div className="text-[10px]">{m.delta >= 0 ? "+" : "−"}{Math.abs(m.pct).toFixed(1)}%</div>
                    </div>
                  </Link>
                ))}
            </div>
          )}
        </Panel>

        <PortfolioReportPanel cards={cards} />
      </div>
    </AppShell>
  );
}
