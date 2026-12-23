import { useEffect, useRef, useState } from "react";
import { sampleCards } from "./sample-cards";

const STEPS = [
  {
    n: "01",
    title: "Scan",
    text: "Photograph the front and back. Mail day? Scan a whole stack in one go.",
  },
  {
    n: "02",
    title: "Confirm",
    text: "Check the details and pick the right version — base, refractor, prizm and more — in one tap.",
  },
  {
    n: "03",
    title: "Track",
    text: "See your collection's total value and which cards are moving.",
  },
] as const;

const SampleTag = () => (
  <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest text-muted-foreground">
    Sample
  </span>
);

function Mock({ step }: { step: number }) {
  if (step === 0) {
    return (
      <div className="flex h-full items-center justify-center gap-5">
        <div className="relative aspect-[5/7] w-[46%] overflow-hidden rounded-[10px]">
          <img
            src={sampleCards.second.url}
            alt=""
            width={600}
            height={840}
            loading="lazy"
            className="size-full object-cover"
          />
          <span aria-hidden="true" className="scan-line animate-sweep absolute inset-x-0" />
        </div>
        <div className="space-y-2">
          <p className="label-mono text-pulse">Stack scan</p>
          {["Front", "Back", "Next card"].map((label, index) => (
            <p key={label} className="flex items-center gap-2 font-mono text-xs">
              <span
                className={`size-2 rounded-full ${index < 2 ? "bg-pulse" : "border border-border"}`}
              />
              {label}
            </p>
          ))}
        </div>
      </div>
    );
  }
  if (step === 1) {
    return (
      <div className="flex h-full flex-col justify-center gap-3">
        {[
          ["Player", "Theo Vance"],
          ["Year", "2021"],
          ["Set", "Northline Select #7"],
        ].map(([label, value]) => (
          <div
            key={label}
            className="flex items-baseline justify-between gap-3 border-b border-border pb-2"
          >
            <span className="label-mono">{label}</span>
            <span className="text-sm font-medium">{value}</span>
          </div>
        ))}
        <p className="label-mono mt-1">Version</p>
        <div className="flex flex-wrap gap-2">
          {["Base", "Refractor", "Prizm", "Gold"].map((version) => (
            <span
              key={version}
              className={`rounded-full border px-3 py-1 font-mono text-xs ${version === "Refractor" ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground"}`}
            >
              {version}
            </span>
          ))}
        </div>
      </div>
    );
  }
  const bars = [42, 46, 50, 57, 60, 68, 74, 78, 84, 90, 95, 100];
  return (
    <div className="flex h-full flex-col justify-center">
      <p className="label-mono">Collection value</p>
      <p className="mt-1 font-mono text-4xl font-semibold text-primary">$2,655.50</p>
      <div aria-hidden="true" className="mt-4 flex h-20 items-end gap-1">
        {bars.map((height, index) => (
          <span
            key={index}
            className={`flex-1 rounded-sm ${index === bars.length - 1 ? "bg-primary" : "bg-primary/35"}`}
            style={{ height: `${height}%` }}
          />
        ))}
      </div>
      <div className="mt-4 space-y-1.5 font-mono text-xs">
        <p className="flex justify-between">
          <span>Marcus Delray</span>
          <span className="text-primary">+$580</span>
        </p>
        <p className="flex justify-between">
          <span>Dane Whitlock</span>
          <span className="text-loss">−$4</span>
        </p>
      </div>
    </div>
  );
}

function MockPanel({ step }: { step: number }) {
  return (
    <div className="glass relative aspect-[4/3] w-full rounded-[14px] p-5">
      <div className="absolute right-3 top-3">
        <SampleTag />
      </div>
      <Mock step={step} />
    </div>
  );
}

export function Steps() {
  const [active, setActive] = useState(0);
  const blocks = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting)
            setActive(Number((entry.target as HTMLElement).dataset["step"] ?? 0));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    for (const block of blocks.current) if (block) observer.observe(block);
    return () => observer.disconnect();
  }, []);

  return (
    <section id="how" className="mx-auto max-w-[1120px] scroll-mt-20 px-5 py-20 lg:py-28">
      <p className="label-mono">How it works</p>
      <h2 className="mt-3 max-w-[14ch] text-4xl font-bold leading-none tracking-tight sm:text-5xl">
        Three taps from shoebox to spreadsheet.
      </h2>
      <div className="mt-10 lg:grid lg:grid-cols-2 lg:gap-16">
        <ol>
          {STEPS.map((step, index) => (
            <li
              key={step.n}
              data-step={index}
              ref={(node) => {
                blocks.current[index] = node;
              }}
              className={`border-l-2 py-8 pl-6 transition-colors duration-300 lg:flex lg:min-h-[52vh] lg:flex-col lg:justify-center ${active === index ? "lg:border-primary" : "lg:border-border"} border-border`}
            >
              <span className="font-mono text-sm text-primary">{step.n}</span>
              <h3
                className={`mt-2 text-3xl font-bold transition-opacity duration-300 sm:text-4xl ${active === index ? "" : "lg:opacity-40"}`}
              >
                {step.title}
              </h3>
              <p
                className={`mt-2 max-w-[38ch] text-muted-foreground transition-opacity duration-300 ${active === index ? "" : "lg:opacity-40"}`}
              >
                {step.text}
              </p>
              <div className="mt-5 lg:hidden">
                <MockPanel step={index} />
              </div>
            </li>
          ))}
        </ol>
        <div className="hidden lg:block">
          <div className="sticky top-[calc(50vh-190px)]">
            <div
              aria-hidden="true"
              className="glow-field pointer-events-none absolute -inset-8 opacity-60"
            />
            <div key={active} className="animate-rise relative">
              <MockPanel step={active} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
