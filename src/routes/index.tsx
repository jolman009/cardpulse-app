import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import cardpulseLogo from "@/assets/cardpulse-horizontal.png.asset.json";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "CardPulse — Scan & value your sports cards" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "description", content: "Scan sports cards with your phone, organize your collection and track estimated values, eBay asking prices and pre-grade checks." },
      { property: "og:title", content: "CardPulse — Scan & value your sports cards" },
      { property: "og:description", content: "Identify, catalog and track your sports card collection from your phone." },
    ],
  }),
  component: Landing,
});

function Landing() {
  const navigate = useNavigate();
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/home", replace: true });
    });
  }, [navigate]);

  return (
    <div className="min-h-screen bg-background grid-bg text-foreground">
      <div className="mx-auto max-w-[960px] px-5 py-8">
        <header className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <img
              src={cardpulseLogo.url}
              alt="CardPulse.app"
              width="655"
              height="198"
              fetchPriority="high"
              className="h-auto w-[210px] max-w-full sm:w-[260px]"
            />
          </div>
          <Link to="/auth" className="shrink-0 text-sm font-semibold text-primary">Sign in</Link>
        </header>

        <section className="mt-14 max-w-[600px] animate-rise">
          <p className="label-mono">For baseball, basketball, football, hockey & soccer collectors</p>
          <h1 className="mt-3 text-[44px] font-bold leading-[0.95] tracking-tight sm:text-6xl">
            Know what every card<br />you own is <span className="text-primary">worth.</span>
          </h1>
          <p className="mt-5 text-base text-muted-foreground">
            Snap a photo of a card. CardPulse reads the player, year and set, files it in your collection, and keeps an up-to-date value estimate — plus honest advice on what to grade, sell or hold.
          </p>
          <Link to="/auth" className="mt-7 inline-flex h-12 items-center justify-center rounded-[10px] bg-primary px-6 font-semibold text-primary-foreground">
            Start your vault — free
          </Link>
          <p className="mt-3 font-mono text-[11px] text-muted-foreground">Works in your phone's browser. No app store download.</p>
        </section>

        <section className="mt-20">
          <p className="label-mono">How it works</p>
          <ol className="mt-4 grid gap-3 sm:grid-cols-3">
            {[
              ["01", "Scan", "Photograph the front and back. Mail day? Scan a whole stack in one go."],
              ["02", "Confirm", "Check the details and pick the right version — base, refractor, prizm and more — in one tap."],
              ["03", "Track", "See your collection's total value and which cards are moving."],
            ].map(([n, t, d]) => (
              <li key={n} className="rounded-[10px] border border-border bg-surface p-4">
                <span className="font-mono text-xs text-primary">{n}</span>
                <h3 className="mt-2 text-lg font-semibold">{t}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{d}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-16">
          <p className="label-mono">What's inside</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {[
              ["Pre-grade check", "Before you pay to grade, AI looks at centering, corners, edges and surface and estimates a PSA range — and whether grading pays off after the fee."],
              ["Vault Advisor", "A short list of cards worth grading, selling or trading, with the reason for each."],
              ["Live eBay listings", "See what sellers are asking right now for the same card, listing by listing."],
              ["Binders & boxes", "Organize by team, rookies, slabs or the real box on your shelf. A card can live in more than one."],
              ["Value history", "Charts of your collection and each card over time, with gains and losses."],
              ["Share & export", "Make a showcase image for any card, or export your collection to a spreadsheet for insurance."],
            ].map(([t, d]) => (
              <div key={t} className="rounded-[10px] border border-border bg-surface p-4">
                <h3 className="font-semibold">{t}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{d}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-16 rounded-[10px] border border-primary/40 bg-surface p-5">
          <p className="label-mono text-primary">Straight talk</p>
          <h2 className="mt-2 text-2xl font-bold">We tell you where numbers come from.</h2>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>• Values are labeled as AI estimates or eBay asking prices — never passed off as sold prices.</li>
            <li>• Pre-grade results are a guide, not an official grade.</li>
            <li>• We never mark a card "Authenticated" — that only comes from a trusted third-party grader.</li>
          </ul>
        </section>

        <section className="mt-16">
          <p className="label-mono">Questions</p>
          <div className="mt-4 space-y-2">
            {[
              ["Is it free?", "Yes, creating a vault and scanning cards is free."],
              ["Do I need to install anything?", "No. Open the site on your phone and use your camera right in the browser."],
              ["Which sports does it support?", "Baseball, basketball, football, hockey, soccer and more."],
              ["Is my collection private?", "Yes. Only you can see your cards unless you choose to share a showcase image."],
            ].map(([q, a]) => (
              <details key={q} className="rounded-[10px] border border-border bg-surface p-4">
                <summary className="cursor-pointer font-semibold">{q}</summary>
                <p className="mt-2 text-sm text-muted-foreground">{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="mt-16 pb-8 text-center">
          <h2 className="text-3xl font-bold">Your collection, finally counted.</h2>
          <Link to="/auth" className="mt-5 inline-flex h-12 items-center justify-center rounded-[10px] bg-primary px-6 font-semibold text-primary-foreground">
            Open your vault
          </Link>
        </section>
      </div>
    </div>
  );
}
