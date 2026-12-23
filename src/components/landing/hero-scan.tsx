import type { PointerEvent } from "react";
import { sampleCards } from "./sample-cards";

const READOUT = [
  ["Player", sampleCards.top.player],
  ["Year", sampleCards.top.year],
  ["Set", sampleCards.top.set],
  ["Sport", sampleCards.top.sport],
] as const;

// The scan bench: a fanned stack of sample cards, a cyan sweep and the readout it produces.
export function HeroScan() {
  const tilt = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    event.currentTarget.style.setProperty("--ry", `${(x * 12).toFixed(2)}deg`);
    event.currentTarget.style.setProperty("--rx", `${(-y * 10).toFixed(2)}deg`);
  };
  const rest = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.style.setProperty("--ry", "0deg");
    event.currentTarget.style.setProperty("--rx", "0deg");
  };

  return (
    <div
      className="relative mx-auto w-full max-w-[420px] py-6"
      onPointerMove={tilt}
      onPointerLeave={rest}
    >
      <div aria-hidden="true" className="glow-field pointer-events-none absolute -inset-10" />
      <div
        className="relative mx-auto w-[min(64vw,300px)] transition-transform duration-300 ease-out lg:mr-14 lg:w-[300px]"
        style={{
          transform: "perspective(900px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg))",
        }}
      >
        <div className="animate-float relative aspect-[5/7]">
          <img
            src={sampleCards.third.url}
            alt=""
            aria-hidden="true"
            width={600}
            height={840}
            className="card-shadow absolute inset-0 size-full translate-x-[20%] rotate-[13deg] rounded-[12px] object-cover opacity-80"
          />
          <img
            src={sampleCards.second.url}
            alt=""
            aria-hidden="true"
            width={600}
            height={840}
            className="card-shadow absolute inset-0 size-full translate-x-[10%] rotate-[6deg] rounded-[12px] object-cover"
          />
          <div className="card-shadow absolute inset-0 overflow-hidden rounded-[12px]">
            <img
              src={sampleCards.top.url}
              alt="A made-up sample basketball card being scanned"
              width={600}
              height={840}
              fetchPriority="high"
              className="size-full object-cover"
            />
            <span aria-hidden="true" className="scan-line animate-sweep absolute inset-x-0" />
            {[
              "left-2 top-2 border-l-2 border-t-2",
              "right-2 top-2 border-r-2 border-t-2",
              "bottom-2 left-2 border-b-2 border-l-2",
              "bottom-2 right-2 border-b-2 border-r-2",
            ].map((corner) => (
              <span
                key={corner}
                aria-hidden="true"
                className={`absolute size-5 border-pulse ${corner}`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="glass relative mx-auto mt-6 w-full max-w-[320px] rounded-[12px] p-4 lg:absolute lg:bottom-0 lg:left-0 lg:mt-0 lg:w-[236px]">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-pulse">
            <span className="animate-live size-1.5 rounded-full bg-pulse" />
            Reading card
          </span>
          <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest text-muted-foreground">
            Sample
          </span>
        </div>
        <dl className="mt-3 space-y-1.5">
          {READOUT.map(([label, value], index) => (
            <div
              key={label}
              className="animate-readout flex items-baseline justify-between gap-3"
              style={{ animationDelay: `${500 + index * 350}ms` }}
            >
              <dt className="label-mono">{label}</dt>
              <dd className="truncate text-sm font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <div
          className="animate-readout mt-3 border-t border-border pt-3"
          style={{ animationDelay: "2000ms" }}
        >
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-pulse">AI estimate</p>
          <p className="mt-0.5 font-mono text-3xl font-semibold text-primary">$1,480</p>
        </div>
      </div>
    </div>
  );
}
