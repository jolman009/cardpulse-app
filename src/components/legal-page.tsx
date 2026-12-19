import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ThemeToggle } from "@/components/theme-provider";

export function LegalPage({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <main className="min-h-screen bg-background grid-bg px-5 py-8 text-foreground">
      <div className="mx-auto max-w-[720px]">
        <header className="flex items-center justify-between gap-3">
          <Link to="/" className="inline-flex min-h-11 items-center text-sm font-semibold text-primary">← Back to home</Link>
          <ThemeToggle />
        </header>
        <p className="label-mono mt-10 text-pulse">CardPulse // Legal</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">{title}</h1>
        <p className="mt-4 text-base leading-7 text-muted-foreground">{intro}</p>
        <p className="mt-4 font-mono text-xs text-muted-foreground">Draft updated December 19, 2026</p>
        <aside aria-label="Draft notice" className="mt-6 rounded-[10px] border border-primary/40 bg-surface p-4 text-sm leading-6">
          Draft for review by Jolman Press. This document is not legal advice and should be reviewed before publication.
        </aside>
        <article className="mt-8 space-y-7 pb-10 text-sm leading-7 text-muted-foreground [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-foreground [&_h3]:mt-5 [&_h3]:mb-1 [&_h3]:font-semibold [&_h3]:text-foreground [&_p+p]:mt-3 [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
          {children}
        </article>
      </div>
    </main>
  );
}