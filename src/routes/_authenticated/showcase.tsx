import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Eye, EyeOff, X } from "lucide-react";
import { Wordmark } from "@/components/app-shell";
import { cardsQuery, usd, useSignedUrl } from "@/lib/cards";
import { showcaseCards, type ShowcaseCard } from "@/lib/showcase";

export const Route = createFileRoute("/_authenticated/showcase")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Showcase — CardPulse" },
      { name: "description", content: "Show the cards you have for trade without revealing what you paid or your notes." },
      { property: "og:title", content: "Showcase — CardPulse" },
      { property: "og:description", content: "A browse view of your cards for trade, made for handing your phone across the table." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(cardsQuery),
  errorComponent: ({ error }) => <div className="p-6 text-sm text-destructive">{error instanceof Error ? error.message : "Could not load your cards."}</div>,
  notFoundComponent: () => <div className="p-6 text-sm text-muted-foreground">Showcase not found.</div>,
  component: Showcase,
});

const chip = (on: boolean) => `shrink-0 rounded-full border px-3 py-1.5 ${on ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground"}`;

function Showcase() {
  const { data: cards } = useSuspenseQuery(cardsQuery);
  const all = useMemo(() => showcaseCards(cards), [cards]);
  const [values, setValues] = useState(false);
  const [sport, setSport] = useState("All");
  const [open, setOpen] = useState<ShowcaseCard | null>(null);
  const sports = useMemo(() => [...new Set(all.map((c) => c.category))].sort(), [all]);
  const shown = sport === "All" ? all : all.filter((c) => c.category === sport);

  return (
    <div className="min-h-screen w-full bg-background grid-bg text-foreground">
      <div className="mx-auto max-w-[430px]">
        <header className="sticky top-0 z-30 border-b border-border bg-background/85 px-4 py-3 backdrop-blur-md">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <div className="min-w-0">
              <Wordmark />
              <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">For trade · {all.length} card{all.length === 1 ? "" : "s"}</p>
            </div>
            <Link to="/trade" className="rounded-full border border-border px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Exit</Link>
          </div>
        </header>

        <main className="space-y-3 px-4 pt-4 pb-6">
          {all.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-semibold">No cards marked for trade yet</p>
              <p className="mt-1 text-[13px] text-muted-foreground">Open a card, or select several in your Vault, and mark them For trade.</p>
              <Link to="/vault" className="mt-4 inline-block rounded-[10px] bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">Go to Vault</Link>
            </div>
          ) : (
            <>
              <div className="flex gap-2 overflow-x-auto font-mono text-[11px] uppercase">
                <button aria-pressed={values} onClick={() => setValues((v) => !v)} className={`flex items-center gap-1.5 ${chip(values)}`}>
                  {values ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />} {values ? "Values shown" : "Values hidden"}
                </button>
                {sports.length > 1 && ["All", ...sports].map((s) => (
                  <button key={s} aria-pressed={sport === s} onClick={() => setSport(s)} className={chip(sport === s)}>{s}</button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {shown.map((c) => <Tile key={c.id} c={c} values={values} onOpen={() => setOpen(c)} />)}
              </div>
              {values && <p className="font-mono text-[10px] leading-relaxed text-muted-foreground">Values are estimates or asking prices, not sold prices.</p>}
            </>
          )}
        </main>
      </div>
      {open && <Closeup c={open} values={values} onClose={() => setOpen(null)} />}
    </div>
  );
}

function Tile({ c, values, onOpen }: { c: ShowcaseCard; values: boolean; onOpen: () => void }) {
  const { data: url } = useSignedUrl(c.frontPath);
  return (
    <button onClick={onOpen} aria-label={`${c.player} — ${c.title}`} className="min-w-0 rounded-[10px] border border-border bg-surface p-2 text-left">
      <div className="relative aspect-[5/7] overflow-hidden rounded-[6px] bg-surface2">
        {url ? <img src={url} alt="" loading="lazy" className="size-full object-contain" /> : <span className="absolute inset-0 grid place-items-center font-mono text-[10px] text-muted-foreground">No photo</span>}
      </div>
      <div className="mt-2 truncate text-[12px] font-semibold">{c.player}</div>
      <div className="truncate text-[11px] text-muted-foreground">{c.title}</div>
      <div className="mt-1 flex items-center justify-between gap-2 font-mono text-[10px]">
        <span className="truncate text-muted-foreground">{c.grade}</span>
        {values && <span className="shrink-0 text-primary">{c.value == null ? "Ask" : usd(c.value, true)}</span>}
      </div>
    </button>
  );
}

function Closeup({ c, values, onClose }: { c: ShowcaseCard; values: boolean; onClose: () => void }) {
  const { data: front } = useSignedUrl(c.frontPath);
  const { data: back } = useSignedUrl(c.backPath);
  const facts = [["Team", c.team], ["Card #", c.cardNumber], ["Sport", c.category], ["Grade", c.grade], ...(values ? [["Value", c.value == null ? "Ask" : usd(c.value)]] : [])] as [string, string | null][];
  return createPortal(
    <div className="fixed inset-0 z-50 overflow-y-auto bg-background/95 backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-label={c.player} className="mx-auto max-w-[430px] space-y-3 p-4" onClick={(e) => e.stopPropagation()}>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
          <div className="min-w-0">
            <h2 className="text-[22px] font-bold leading-tight">{c.player}</h2>
            <p className="text-[13px] text-muted-foreground">{c.title}</p>
          </div>
          <button aria-label="Close" onClick={onClose} className="grid size-10 place-items-center rounded-full border border-border"><X className="size-4" /></button>
        </div>
        <div className={`grid gap-2 ${front && back ? "grid-cols-2" : "grid-cols-1"}`}>
          {[front, back].map((u, i) => u && <img key={i} src={u} alt={i ? "Back" : "Front"} className="w-full rounded-[10px] border border-border object-contain" />)}
        </div>
        <div className="rounded-[10px] border border-border bg-surface">
          {facts.filter(([, v]) => v).map(([k, v]) => (
            <div key={k} className="flex items-center justify-between border-b border-border px-3 py-2.5 last:border-0">
              <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{k}</span>
              <span className="text-sm">{v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}
