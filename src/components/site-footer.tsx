import { Link } from "@tanstack/react-router";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-background px-4 pt-5 pb-[calc(6rem+env(safe-area-inset-bottom))] text-center text-muted-foreground">
      <nav aria-label="Legal" className="mx-auto flex max-w-[960px] flex-wrap items-center justify-center gap-x-6 gap-y-1">
        <Link to="/terms" className="inline-flex min-h-11 items-center text-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">Terms of Service</Link>
        <Link to="/privacy" className="inline-flex min-h-11 items-center text-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">Privacy Policy</Link>
        <Link to="/connect" className="inline-flex min-h-11 items-center text-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">Connect your assistant</Link>
      </nav>
      <p className="mt-2 font-mono text-[11px]">CardPulse · Your collection, finally counted.</p>
    </footer>
  );
}