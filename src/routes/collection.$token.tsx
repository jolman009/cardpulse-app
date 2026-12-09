import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpen, Layers3 } from "lucide-react";
import { ThemeToggle } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import { cardTitle, usd, VERIFICATION_LABEL } from "@/lib/cards";
import { containerIcon } from "@/lib/containers";
import {
  PUBLIC_APP_URL,
  sharedCollectionQuery,
  sharedCollectionValue,
  type SharedCard,
} from "@/lib/sharing";

export const Route = createFileRoute("/collection/$token")({
  staticData: { sitemap: false },
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(sharedCollectionQuery(params.token)),
  head: ({ loaderData }) => {
    const title = loaderData
      ? `${loaderData.name} — Shared collection | CardPulse`
      : "Collection unavailable — CardPulse";
    const description = loaderData
      ? `Explore ${loaderData.name}: ${loaderData.card_count} sports card${loaderData.card_count === 1 ? "" : "s"} shared on CardPulse.`
      : "This CardPulse collection link is unavailable or sharing has been turned off.";
    const imagePath = loaderData?.cards.find((card) => card.front_url)?.front_url;
    const image = imagePath ? new URL(imagePath, PUBLIC_APP_URL).toString() : undefined;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: image ? "summary_large_image" : "summary" },
        { name: "robots", content: "noindex, follow" },
        ...(image
          ? [
              { property: "og:image", content: image },
              { name: "twitter:image", content: image },
            ]
          : []),
      ],
    };
  },
  component: SharedCollectionPage,
});

function SharedCollectionPage() {
  const { token } = Route.useParams();
  const { data: collection } = useSuspenseQuery(sharedCollectionQuery(token));

  if (!collection) {
    return (
      <div className="min-h-screen bg-background grid-bg px-4 py-6 text-foreground">
        <Brand />
        <main className="mx-auto flex max-w-lg flex-col items-center py-24 text-center">
          <BookOpen className="size-10 text-muted-foreground" />
          <h1 className="mt-5 text-2xl font-semibold">This collection isn’t available</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            The link may be incorrect, or the collector turned off sharing.
          </p>
          <Button asChild className="mt-6">
            <Link to="/">Visit CardPulse</Link>
          </Button>
        </main>
      </div>
    );
  }

  const Icon = containerIcon(collection.type);
  const total = sharedCollectionValue(collection.cards);
  return (
    <div className="min-h-screen bg-background grid-bg text-foreground">
      <header className="border-b border-border bg-background/90">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <Brand />
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8 sm:py-12">
        <div className="animate-rise">
          <p className="label-mono">Shared collection · read only</p>
          <div className="mt-3 flex items-start gap-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-[12px] border border-primary/40 bg-primary/10">
              <Icon className="size-6 text-primary" />
            </span>
            <div className="min-w-0">
              <h1 className="break-words text-3xl font-semibold tracking-tight sm:text-4xl">
                {collection.name}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                A collector’s selection, shared with CardPulse.
              </p>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-[12px] border border-border bg-surface p-4">
              <p className="label-mono">Cards</p>
              <p className="mt-1 font-mono text-2xl text-foreground">{collection.card_count}</p>
            </div>
            <div className="rounded-[12px] border border-border bg-surface p-4">
              <p className="label-mono">Estimated total</p>
              <p className="mt-1 font-mono text-2xl text-primary">{usd(total)}</p>
            </div>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            Values are saved AI/market estimates, not confirmed sale prices. Card authenticity is
            only claimed when identified by a trusted third-party source.
          </p>
        </div>

        {collection.cards.length ? (
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {collection.cards.map((card) => (
              <PublicCardTile key={card.id} card={card} />
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-[12px] border border-dashed border-border bg-surface px-4 py-16 text-center">
            <Layers3 className="mx-auto size-8 text-muted-foreground" />
            <p className="mt-3 text-sm font-semibold">This collection is empty</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Check back after the collector adds cards.
            </p>
          </div>
        )}
        {collection.card_count > collection.cards.length && (
          <p className="mt-4 text-center font-mono text-[11px] text-muted-foreground">
            Showing the first {collection.cards.length} of {collection.card_count} cards.
          </p>
        )}

        <section className="mt-12 flex flex-col items-start justify-between gap-4 rounded-[14px] border border-primary/30 bg-surface p-5 sm:flex-row sm:items-center">
          <div>
            <p className="font-semibold">Know what every card in your collection is worth.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Scan, organize and track your cards free in your browser.
            </p>
          </div>
          <Button asChild className="shrink-0">
            <Link to="/">
              Start your Vault <ArrowRight />
            </Link>
          </Button>
        </section>
      </main>
      <footer className="mx-auto max-w-5xl px-4 pb-8 pt-4 font-mono text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
        Shared via CardPulse · Estimates are not appraisals
      </footer>
    </div>
  );
}

function Brand() {
  return (
    <Link to="/" className="font-mono text-sm font-medium tracking-[0.12em] text-foreground">
      <span className="text-primary">CARD</span>PULSE
    </Link>
  );
}

function PublicCardTile({ card }: { card: SharedCard }) {
  return (
    <article className="min-w-0 overflow-hidden rounded-[12px] border border-border bg-surface">
      <div className="relative aspect-[5/7] bg-surface2">
        {card.front_url ? (
          <img
            src={card.front_url}
            alt={`${card.player || "Unknown player"} card`}
            className="size-full object-contain"
          />
        ) : (
          <span className="absolute inset-0 grid place-items-center font-mono text-xs text-muted-foreground">
            {card.year ?? "No photo"}
          </span>
        )}
        <span className="absolute left-2 top-2 rounded-full border border-border bg-background/90 px-2 py-1 font-mono text-[9px] uppercase text-muted-foreground">
          {VERIFICATION_LABEL[card.verification]}
        </span>
      </div>
      <div className="p-3">
        <h2 className="truncate text-sm font-semibold">{card.player || "Unknown player"}</h2>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">{cardTitle(card)}</p>
        <p className="mt-1 truncate font-mono text-[10px] uppercase text-muted-foreground">
          {card.category ?? "Other"}
          {card.card_number ? ` · #${card.card_number}` : ""}
        </p>
        <div className="mt-3 flex items-end justify-between gap-2 border-t border-border pt-2">
          <span className="font-mono text-sm text-primary">{usd(card.estimated_value)}</span>
          <span className="truncate text-right font-mono text-[10px] text-muted-foreground">
            {card.grade ? `${card.grading_company ?? "Graded"} ${card.grade}` : "Raw"}
          </span>
        </div>
        <p className="mt-1 font-mono text-[8px] uppercase tracking-wider text-muted-foreground">
          Estimated value
        </p>
      </div>
    </article>
  );
}
