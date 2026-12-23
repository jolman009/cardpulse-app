import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";

const ITEMS = [
  "Baseball",
  "Basketball",
  "Football",
  "Hockey",
  "Soccer",
  "Scan a whole stack",
  "Pre-grade check",
  "eBay asking prices",
  "Value history",
  "Trade Desk",
  "Binders & boxes",
];

export function Ticker() {
  const [playing, setPlaying] = useState(false);
  // Decided after mount: the server cannot read the visitor's motion setting.
  useEffect(() => {
    setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden} className="flex shrink-0 items-center">
      {ITEMS.map((item) => (
        <li
          key={item}
          className="flex items-center whitespace-nowrap font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground"
        >
          <span className="px-5">{item}</span>
          <span aria-hidden="true" className="size-1 rounded-full bg-primary" />
        </li>
      ))}
    </ul>
  );

  return (
    <section
      aria-label="What CardPulse covers"
      className="relative border-y border-border bg-surface/60"
    >
      <div className="overflow-hidden py-3 pr-12">
        <div
          className="animate-marquee flex w-max hover:[animation-play-state:paused]"
          style={{ animationPlayState: playing ? "running" : "paused" }}
        >
          {row(false)}
          {row(true)}
        </div>
      </div>
      <button
        type="button"
        onClick={() => setPlaying((value) => !value)}
        aria-label={playing ? "Pause scrolling list" : "Play scrolling list"}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center border-l border-border bg-background text-muted-foreground hover:text-foreground"
      >
        {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
      </button>
    </section>
  );
}
