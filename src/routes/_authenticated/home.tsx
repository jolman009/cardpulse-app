import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { AppShell, Panel, TopBar } from "@/components/app-shell";
import cardpulseWordmark from "@/assets/cardpulse-header-wordmark.png.asset.json";
import cardpulseWordmarkLight from "@/assets/cardpulse-header-wordmark-light.png.asset.json";
import { allValuationsQuery, cardsQuery, cardTitle, usd, VERIFICATION_LABEL } from "@/lib/cards";

export const Route = createFileRoute("/_authenticated/home")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Dashboard — CardPulse" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "description", content: "Your collection value, top holdings and recent additions." },
      { property: "og:title", content: "Dashboard — CardPulse" },
      { property: "og:description", content: "Your sports card collection at a glance." },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(cardsQuery), context.queryClient.ensureQueryData(allValuationsQuery)]),
  component: Home,
});

function Home() {
  const { data: cards } = useSuspenseQuery(cardsQuery);
  const { data: vals } = useSuspenseQuery(allValuationsQuery);
  const total = cards.reduce((s, c) => s + Number(c.estimated_value ?? 0), 0);
  const top = [...cards].sort((a, b) => Number(b.estimated_value ?? 0) - Number(a.estimated_value ?? 0)).slice(0, 5);
  const recent = cards.slice(0, 5);

  // Portfolio series: running total of latest value per card, over valuation events
  const latest = new Map<string, number>();
  const series: number[] = [];
  for (const v of vals) {
    latest.set(v.card_id, Number(v.value));
    series.push([...latest.values()].reduce((a, b) => a + b, 0));
  }
  const bars = series.slice(-12);
  const max = Math.max(1, ...bars);

  return (
    <AppShell header={<TopBar left={<>
      <img src={cardpulseWordmark.url} alt="CardPulse" width="357" height="66" fetchPriority="high" className="hidden h-auto w-[155px] max-w-full dark:block" />
      <img src={cardpulseWordmarkLight.url} alt="CardPulse" width="357" height="66" fetchPriority="high" className="block h-auto w-[155px] max-w-full dark:hidden" />
    </>} right={`${cards.length} cards`} sub={<span>Values are <span className="text-primary">AI estimates</span>, not appraisals</span>} />}>
      <div className="px-4 pt-5 pb-4 animate-rise">
        <Panel>
          <div className="label-mono">Total value · AI estimate</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-[40px] font-bold leading-none tracking-tight">{Math.round(total).toLocaleString("en-US")}</span>
            <span className="font-mono text-[15px] text-muted-foreground">USD</span>
          </div>
          <div className="mt-4 flex h-[52px] items-end gap-1.5">
            {bars.length === 0
              ? Array.from({ length: 12 }).map((_, i) => <span key={i} className="h-[10%] w-full rounded-sm bg-surface2" />)
              : bars.map((b, i) => (
                  <span
                    key={i}
                    className={`w-full rounded-sm ${i >= bars.length - 3 ? "bg-primary/60" : "bg-surface2"}`}
                    style={{ height: `${Math.max(6, (b / max) * 100)}%` }}
                  />
                ))}
          </div>
          <div className="mt-3 flex gap-4"><Link to="/analytics" className="font-mono text-[10px] uppercase tracking-wider text-primary">Explore analytics →</Link><Link to="/advisor" className="font-mono text-[10px] uppercase tracking-wider text-primary">Vault Advisor →</Link></div>
        </Panel>
      </div>

      {cards.length === 0 ? (
        <div className="px-4 animate-rise">
          <Panel className="text-center">
            <p className="label-mono">Empty vault</p>
            <p className="mt-2 text-sm text-muted-foreground">Scan your first card to start tracking.</p>
            <Link to="/scan" className="mt-4 inline-flex h-11 items-center rounded-[10px] bg-primary px-5 font-semibold text-primary-foreground">
              Scan a card
            </Link>
          </Panel>
        </div>
      ) : (
        <>
          <div className="px-4 pb-4 animate-rise [animation-delay:60ms]">
            <div className="mb-2 flex items-center justify-between">
              <span className="label-mono">Top holdings</span>
              <Link to="/vault" className="font-mono text-[10px] text-primary">view all</Link>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {top.map((c) => (
                <Link key={c.id} to="/card/$id" params={{ id: c.id }} className="min-w-[150px] rounded-[8px] border border-border bg-surface p-3">
                  <div className="font-mono text-[9px] text-muted-foreground">{VERIFICATION_LABEL[c.verification]}</div>
                  <div className="mt-0.5 truncate text-[12px] font-semibold">{cardTitle(c)}</div>
                  <div className="truncate text-[11px] text-muted-foreground">{c.player}{c.card_number ? ` #${c.card_number}` : ""}</div>
                  <div className="mt-2 text-[15px] font-bold text-primary">{usd(Number(c.estimated_value ?? 0) || null)}</div>
                </Link>
              ))}
            </div>
          </div>
          <div className="px-4 pb-4 animate-rise [animation-delay:120ms]">
            <div className="label-mono mb-2">Recently added</div>
            <div className="space-y-1.5">
              {recent.map((c) => (
                <Link key={c.id} to="/card/$id" params={{ id: c.id }} className="flex items-center gap-3 rounded-[8px] border border-border bg-surface px-3 py-2">
                  <div className="grid size-8 shrink-0 place-items-center rounded-[6px] bg-surface2 font-mono text-[10px] text-primary outline-1 -outline-offset-1 outline-primary/30">
                    {c.year ? String(c.year).slice(-2) : "--"}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12px] font-medium">{cardTitle(c)} {c.player}</div>
                    <div className="font-mono text-[10px] text-muted-foreground">
                      {VERIFICATION_LABEL[c.verification]}{c.grade ? ` · ${c.grading_company ?? ""} ${c.grade}` : ""}
                    </div>
                  </div>
                  <div className="font-mono text-[12px] text-primary">{usd(c.estimated_value == null ? null : Number(c.estimated_value), true)}</div>
                </Link>
              ))}
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
}
