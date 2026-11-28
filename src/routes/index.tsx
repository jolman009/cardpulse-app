import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Diamond Vault — Scan & value your sports cards" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "description", content: "Point your camera at a sports card to identify it, log it and track its estimated value." },
      { property: "og:title", content: "Diamond Vault — Scan & value your sports cards" },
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
      <div className="mx-auto flex min-h-screen max-w-[430px] flex-col px-5 py-8">
        <div className="flex items-center gap-2">
          <span className="size-2.5 rounded-full bg-primary animate-live" />
          <span className="label-mono">Diamond Vault // live</span>
        </div>
        <div className="mt-auto animate-rise">
          <p className="label-mono">Sports card intelligence</p>
          <h1 className="mt-3 text-[44px] font-bold leading-[0.95] tracking-tight">
            Scan it.<br />Log it.<br /><span className="text-primary">Know its worth.</span>
          </h1>
          <p className="mt-4 text-sm text-muted-foreground">
            Photograph a card, let AI read the player, set and grade, and watch your collection's estimated value over time.
          </p>
          <div className="mt-6 grid grid-cols-3 gap-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            {["Camera ID", "Inventory", "Value trend"].map((t) => (
              <div key={t} className="rounded-[8px] border border-border bg-surface px-2 py-3 text-center">{t}</div>
            ))}
          </div>
          <Link to="/auth" className="mt-6 flex h-12 items-center justify-center rounded-[10px] bg-primary font-semibold text-primary-foreground">
            Open your vault
          </Link>
        </div>
      </div>
    </div>
  );
}
