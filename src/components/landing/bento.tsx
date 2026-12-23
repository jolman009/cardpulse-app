import type { ReactNode } from "react";
import { sampleCards } from "./sample-cards";

const SampleTag = () => (
  <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest text-muted-foreground">
    Sample
  </span>
);

function Tile({
  title,
  text,
  className = "",
  children,
}: {
  title: string;
  text: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <article
      className={`reveal group relative flex flex-col overflow-hidden rounded-[14px] border border-border bg-surface p-5 transition-colors hover:border-primary/50 ${className}`}
    >
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mt-1 max-w-[46ch] text-sm text-muted-foreground">{text}</p>
      {children ? <div className="mt-5 flex-1">{children}</div> : null}
    </article>
  );
}

const GAUGES = [
  ["Centering", 85],
  ["Corners", 90],
  ["Edges", 85],
  ["Surface", 80],
] as const;
const SERIES = [1890, 1925, 1960, 2040, 2075, 2190, 2260, 2310, 2420, 2515, 2590, 2655];

function Sparkline() {
  const min = Math.min(...SERIES);
  const max = Math.max(...SERIES);
  const points = SERIES.map(
    (value, index) =>
      `${(index / (SERIES.length - 1)) * 300},${76 - ((value - min) / (max - min)) * 68}`,
  );
  return (
    <svg viewBox="0 0 300 80" preserveAspectRatio="none" aria-hidden="true" className="h-24 w-full">
      <path d={`M0,80 L${points.join(" L")} L300,80 Z`} className="fill-primary/15" />
      <polyline
        points={points.join(" ")}
        fill="none"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
        className="stroke-primary"
      />
    </svg>
  );
}

export function Bento() {
  return (
    <section className="mx-auto max-w-[1120px] px-5 pb-20 lg:pb-28">
      <p className="label-mono">What's inside</p>
      <h2 className="mt-3 max-w-[16ch] text-4xl font-bold leading-none tracking-tight sm:text-5xl">
        A whole card shop counter in your pocket.
      </h2>

      <div className="mt-10 grid gap-3 md:grid-cols-6">
        <Tile
          className="md:col-span-4 md:row-span-2"
          title="Pre-grade check"
          text="Before you pay to grade, AI looks at centering, corners, edges and surface and estimates a PSA range — and whether grading pays off after the fee."
        >
          <div className="grid gap-5 sm:grid-cols-[150px_minmax(0,1fr)] sm:items-center">
            <div className="relative mx-auto aspect-[5/7] w-[150px] overflow-hidden rounded-[8px]">
              <img
                src={sampleCards.third.url}
                alt=""
                width={600}
                height={840}
                loading="lazy"
                className="size-full object-cover"
              />
              {[
                "left-1.5 top-1.5 border-l-2 border-t-2",
                "right-1.5 top-1.5 border-r-2 border-t-2",
                "bottom-1.5 left-1.5 border-b-2 border-l-2",
                "bottom-1.5 right-1.5 border-b-2 border-r-2",
              ].map((corner) => (
                <span
                  key={corner}
                  aria-hidden="true"
                  className={`absolute size-4 border-pulse ${corner}`}
                />
              ))}
            </div>
            <div className="space-y-5">
              <div className="space-y-3">
                {GAUGES.map(([label, score]) => (
                  <div
                    key={label}
                    className="grid grid-cols-[84px_minmax(0,1fr)_32px] items-center gap-3"
                  >
                    <span className="label-mono">{label}</span>
                    <span className="h-1.5 overflow-hidden rounded-full bg-surface2">
                      <span
                        className="block h-full rounded-full bg-pulse"
                        style={{ width: `${score}%` }}
                      />
                    </span>
                    <span className="text-right font-mono text-xs">{(score / 10).toFixed(1)}</span>
                  </div>
                ))}
              </div>
              <div className="rounded-[10px] border border-border bg-background p-4">
                <div className="flex items-center justify-between gap-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-pulse">
                    AI pre-grade
                  </p>
                  <SampleTag />
                </div>
                <p className="mt-1 font-mono text-4xl font-semibold">PSA 8–9</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  A guide, not an official grade.
                </p>
              </div>
            </div>
          </div>
        </Tile>

        <Tile
          className="md:col-span-2"
          title="Vault Advisor"
          text="A short list of cards worth grading, selling or trading, with the reason for each."
        >
          <div className="flex flex-wrap gap-2 font-mono text-xs">
            <span className="rounded-full bg-primary px-3 py-1 text-primary-foreground">Grade</span>
            <span className="rounded-full border border-border px-3 py-1">Sell</span>
            <span className="rounded-full border border-border px-3 py-1">Trade</span>
            <span className="rounded-full border border-border px-3 py-1">Check first</span>
          </div>
        </Tile>

        <Tile
          className="md:col-span-2"
          title="Live eBay listings"
          text="See what sellers are asking right now for the same card, listing by listing."
        >
          <ul className="space-y-1.5 font-mono text-xs">
            {["$1,395", "$1,480", "$1,560"].map((price, index) => (
              <li
                key={price}
                className="flex justify-between border-b border-border pb-1.5 last:border-0"
              >
                <span className="text-muted-foreground">Asking · listing {index + 1}</span>
                <span>{price}</span>
              </li>
            ))}
          </ul>
          <div className="mt-2">
            <SampleTag />
          </div>
        </Tile>

        <Tile
          className="md:col-span-3"
          title="Value history"
          text="Charts of your collection and each card over time, with gains and losses."
        >
          <Sparkline />
        </Tile>

        <Tile
          className="md:col-span-3"
          title="Trade Desk"
          text="Put both sides of a deal next to each other and see the gap before you shake on it."
        >
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 font-mono">
            <div className="rounded-[10px] border border-border bg-background p-3">
              <p className="label-mono">You give</p>
              <p className="mt-1 text-xl font-semibold">$420</p>
            </div>
            <span aria-hidden="true" className="text-muted-foreground">
              ⇄
            </span>
            <div className="rounded-[10px] border border-border bg-background p-3">
              <p className="label-mono">You get</p>
              <p className="mt-1 text-xl font-semibold">$380</p>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 font-mono text-xs">
            <span>
              To balance: <span className="text-primary">they add $40</span>
            </span>
            <SampleTag />
          </div>
        </Tile>

        <Tile
          className="md:col-span-2"
          title="Binders & boxes"
          text="Organize by team, rookies, slabs or the real box on your shelf. A card can live in more than one."
        />
        <Tile
          className="md:col-span-2"
          title="Showcase"
          text="Mark cards For trade and hand your phone over: a full-screen view with your private details left out."
        />
        <Tile
          className="md:col-span-2"
          title="Share & export"
          text="Make a showcase image for any card, or export your collection to a spreadsheet for insurance."
        />
      </div>
    </section>
  );
}
