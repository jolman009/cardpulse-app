import { Link } from "@tanstack/react-router";

const RULES = [
  "Values are labeled as AI estimates or eBay asking prices — never passed off as sold prices.",
  "Pre-grade results are a guide, not an official grade.",
  "We never mark a card “Authenticated” — that only comes from a trusted third-party grader.",
];

export function StraightTalk() {
  return (
    <section className="border-y border-border bg-surface/60">
      <div className="mx-auto grid max-w-[1120px] gap-10 px-5 py-20 lg:grid-cols-[1.1fr_1fr] lg:py-28">
        <div className="reveal">
          <p className="label-mono text-primary">Straight talk</p>
          <h2 className="mt-3 text-4xl font-bold leading-[0.95] tracking-tight sm:text-6xl">
            We tell you where numbers come from.
          </h2>
        </div>
        <ol className="reveal divide-y divide-border self-end">
          {RULES.map((rule, index) => (
            <li key={rule} className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 py-4">
              <span className="font-mono text-xs text-primary">0{index + 1}</span>
              <span className="text-base">{rule}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const QUESTIONS = [
  ["Is it free?", "Yes, creating a vault and scanning cards is free."],
  [
    "Do I need to install anything?",
    "No. Open the site on your phone and use your camera right in the browser.",
  ],
  ["Which sports does it support?", "Baseball, basketball, football, hockey, soccer and more."],
  [
    "Is my collection private?",
    "Yes. Only you can see your cards unless you choose to share a showcase image.",
  ],
] as const;

export function Questions() {
  return (
    <section className="mx-auto grid max-w-[1120px] gap-8 px-5 py-20 lg:grid-cols-[1fr_1.4fr] lg:py-28">
      <div>
        <p className="label-mono">Questions</p>
        <h2 className="mt-3 text-4xl font-bold leading-none tracking-tight">Before you scan.</h2>
      </div>
      <div className="divide-y divide-border border-y border-border">
        {QUESTIONS.map(([question, answer]) => (
          <details key={question} className="group py-4">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">
              {question}
              <span
                aria-hidden="true"
                className="font-mono text-primary transition-transform group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <p className="mt-1 max-w-[52ch] text-muted-foreground">{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function Closing() {
  return (
    <section className="px-5 pb-16">
      <div className="relative mx-auto max-w-[1120px] overflow-hidden rounded-[20px] border border-border bg-surface px-6 py-16 text-center sm:py-24">
        <div
          aria-hidden="true"
          className="grid-bg absolute inset-0"
          style={{ maskImage: "radial-gradient(70% 80% at 50% 50%, black, transparent)" }}
        />
        <div
          aria-hidden="true"
          className="glow-field pointer-events-none absolute inset-0 opacity-70"
        />
        <div className="relative">
          <h2 className="mx-auto max-w-[14ch] text-4xl font-bold leading-[0.95] tracking-tight sm:text-6xl">
            Your collection, finally counted.
          </h2>
          <Link
            to="/auth"
            className="mt-8 inline-flex h-12 items-center justify-center rounded-[10px] bg-primary px-7 font-semibold text-primary-foreground transition-transform hover:-translate-y-0.5"
          >
            Open your vault
          </Link>
        </div>
      </div>
    </section>
  );
}
