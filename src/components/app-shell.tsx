import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ThemeToggle } from "@/components/theme-provider";
import cardMask from "@/assets/cardpulse-wordmark-card-mask.png.asset.json";
import pulseMask from "@/assets/cardpulse-wordmark-pulse-mask.png.asset.json";

const TABS = [
  { to: "/home", label: "Home" },
  { to: "/scan", label: "Scan" },
  { to: "/vault", label: "Vault" },
  { to: "/trade", label: "Trade" },
  { to: "/me", label: "Me" },
] as const;

export function AppShell({ children, header }: { children: ReactNode; header?: ReactNode }) {
  return (
    <div className="min-h-screen w-full bg-background grid-bg text-foreground">
      <div className="mx-auto flex min-h-screen max-w-[430px] flex-col">
        {header}
        <main className="flex-1 pb-20">{children}</main>
      </div>
      <nav className="fixed bottom-0 left-1/2 z-30 w-full max-w-[430px] -translate-x-1/2 border-t border-border bg-background/90 backdrop-blur-md pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-5">
          {TABS.map((t) => (
            <Link
              key={t.to}
              to={t.to}
              className="group flex flex-col items-center gap-1 py-2.5 text-muted-foreground"
              activeProps={{ className: "text-primary", "data-active": "true" } as never}
            >
              <span className="size-1.5 rounded-full border border-current group-data-[active=true]:bg-primary" />
              <span className="font-mono text-[10px] uppercase tracking-wider">{t.label}</span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}

export function TopBar({ left, right, sub }: { left: ReactNode; right?: ReactNode; sub?: ReactNode }) {
  return (
    <div className="sticky top-0 z-30 border-b border-border bg-background/85 px-4 py-3 backdrop-blur-md">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-block size-2.5 shrink-0 rounded-full bg-pulse animate-live" />
          <span className="truncate font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{left}</span>
        </div>
        <div className="flex items-center gap-2">
          {right && <span className="font-mono text-[11px] text-muted-foreground">{right}</span>}
          <ThemeToggle />
        </div>
      </div>
      {sub && <div className="mt-2 font-mono text-[11px] text-muted-foreground">{sub}</div>}
    </div>
  );
}

export function Wordmark() {
  const layer = (url: string) => ({ maskImage: `url(${url})`, maskSize: "100% 100%", maskRepeat: "no-repeat" });
  return (
    <span role="img" aria-label="CardPulse" className="relative block aspect-[357/66] w-[155px] max-w-full">
      <span className="absolute inset-0 bg-foreground" style={layer(cardMask.url)} />
      <span className="absolute inset-0 bg-pulse" style={layer(pulseMask.url)} />
    </span>
  );
}

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-[10px] border border-border bg-surface p-4 ${className}`}>{children}</div>;
}
