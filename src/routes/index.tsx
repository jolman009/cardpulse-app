import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { LandingLockup } from "@/components/brand-lockup";
import { HeroScan } from "@/components/landing/hero-scan";
import { Ticker } from "@/components/landing/ticker";
import { Steps } from "@/components/landing/steps";
import { Bento } from "@/components/landing/bento";
import { StraightTalk, Questions, Closing } from "@/components/landing/closing";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "CardPulse — Scan & value your sports cards" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "description",
        content:
          "Scan sports cards with your phone, organize your collection and track estimated values, eBay asking prices and pre-grade checks.",
      },
      { property: "og:title", content: "CardPulse — Scan & value your sports cards" },
      {
        property: "og:description",
        content: "Identify, catalog and track your sports card collection from your phone.",
      },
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
    <div className="landing-motion min-h-screen overflow-x-clip bg-background text-foreground">
      <header className="glass sticky top-0 z-40 border-x-0 border-t-0">
        <div className="mx-auto flex h-14 max-w-[1120px] items-center justify-between gap-3 px-5">
          <div className="min-w-0">
            <LandingLockup className="w-[150px] sm:w-[172px]" />
          </div>
          <nav className="flex shrink-0 items-center gap-1 text-sm font-semibold">
            <Link
              to="/connect"
              className="hidden min-h-11 items-center px-3 text-muted-foreground hover:text-foreground sm:inline-flex"
            >
              Connect an assistant
            </Link>
            <Link
              to="/auth"
              className="inline-flex min-h-11 items-center rounded-[10px] px-3 text-primary"
            >
              Sign in
            </Link>
          </nav>
        </div>
      </header>

      <section className="relative">
        <div
          aria-hidden="true"
          className="grid-bg absolute inset-0"
          style={{ maskImage: "linear-gradient(to bottom, black 55%, transparent)" }}
        />
        <div className="relative mx-auto grid max-w-[1120px] items-center gap-8 px-5 pb-16 pt-12 lg:grid-cols-[1.15fr_1fr] lg:gap-6 lg:pb-24 lg:pt-20">
          <div className="animate-rise">
            <p className="label-mono">
              For baseball, basketball, football, hockey & soccer collectors
            </p>
            <h1 className="mt-4 text-[clamp(2.75rem,8.5vw,6rem)] font-bold leading-[0.9] tracking-tight">
              Know what every card you own is <span className="text-primary">worth.</span>
            </h1>
            <p className="mt-6 max-w-[52ch] text-base text-muted-foreground sm:text-lg">
              Snap a photo of a card. CardPulse reads the player, year and set, files it in your
              collection, and keeps an up-to-date value estimate — plus honest advice on what to
              grade, sell or hold.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
              <Link
                to="/auth"
                className="inline-flex h-12 items-center justify-center rounded-[10px] bg-primary px-6 font-semibold text-primary-foreground transition-transform hover:-translate-y-0.5"
              >
                Start your vault — free
              </Link>
              <a
                href="#how"
                className="inline-flex min-h-11 items-center font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground hover:text-foreground"
              >
                See how it works ↓
              </a>
            </div>
            <p className="mt-4 font-mono text-[11px] text-muted-foreground">
              Works in your phone's browser.
            </p>
          </div>
          <HeroScan />
        </div>
      </section>

      <Ticker />
      <Steps />
      <Bento />
      <StraightTalk />
      <Questions />
      <Closing />
    </div>
  );
}
