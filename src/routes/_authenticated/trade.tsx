import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { AppShell, TopBar } from "@/components/app-shell";
import { TradeDesk } from "@/components/trade-desk";
import { cardsQuery } from "@/lib/cards";

export const Route = createFileRoute("/_authenticated/trade")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Trade desk — CardPulse" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "description", content: "Compare both sides of a card trade and see the cash needed to balance it." },
      { property: "og:title", content: "Trade desk — CardPulse" },
      { property: "og:description", content: "A deal calculator for card shows and trade nights." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(cardsQuery),
  errorComponent: ({ error }) => <div className="p-6 text-sm text-destructive">{error instanceof Error ? error.message : "Could not load your Vault."}</div>,
  notFoundComponent: () => <div className="p-6 text-sm text-muted-foreground">Trade desk not found.</div>,
  component: Trade,
});

function Trade() {
  const { data: cards } = useSuspenseQuery(cardsQuery);
  const forTrade = cards.filter((c) => c.for_trade).length;
  return (
    <AppShell header={<TopBar left="Trade desk" right={`${cards.length} in vault`} />}>
      <div className="px-4 pt-4">
        <Link to="/showcase" className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[10px] border border-primary/50 bg-surface px-4 py-3">
          <span className="min-w-0">
            <span className="block text-sm font-semibold">Open Showcase</span>
            <span className="block truncate text-[12px] text-muted-foreground">{forTrade} card{forTrade === 1 ? "" : "s"} for trade · hides what you paid and your notes</span>
          </span>
          <span aria-hidden className="font-mono text-primary">→</span>
        </Link>
      </div>
      <TradeDesk cards={cards} />
    </AppShell>
  );
}
