import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Plus, Search, Share2, X } from "lucide-react";
import { toast } from "sonner";
import { AppShell, Panel, TopBar } from "@/components/app-shell";
import { CollectionShareDialog } from "@/components/collection-share";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { cardsQuery, cardTitle, usd, useSignedUrl, type Card } from "@/lib/cards";
import {
  addCardsToContainer,
  cardContainersQuery,
  collectionSharesQuery,
  containerIcon,
  containersQuery,
  removeCardsFromContainer,
  type Container,
  type ContainerType,
} from "@/lib/containers";

export const Route = createFileRoute("/_authenticated/binders")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Binders & boxes — CardPulse" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "description",
        content: "Organize your sports cards into binders, boxes and slab cases.",
      },
      { property: "og:title", content: "Binders & boxes — CardPulse" },
      {
        property: "og:description",
        content: "Organize your card collection into binders and boxes.",
      },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(cardsQuery),
      context.queryClient.ensureQueryData(containersQuery),
      context.queryClient.ensureQueryData(cardContainersQuery),
      context.queryClient.ensureQueryData(collectionSharesQuery),
    ]),
  component: Binders,
});

const STARTERS: { name: string; type: ContainerType }[] = [
  { name: "Rookies", type: "binder" },
  { name: "Team", type: "box" },
  { name: "Graded Slabs", type: "slab_case" },
];

function Binders() {
  const { data: cards } = useSuspenseQuery(cardsQuery);
  const { data: containers } = useSuspenseQuery(containersQuery);
  const { data: links } = useSuspenseQuery(cardContainersQuery);
  const { data: shares } = useSuspenseQuery(collectionSharesQuery);
  const qc = useQueryClient();
  const [open, setOpen] = useState<Container | null>(null);
  const [shareOpen, setShareOpen] = useState<Container | null>(null);
  const [busy, setBusy] = useState(false);
  const byId = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);
  const missing = STARTERS.filter(
    (s) => !containers.some((c) => c.name.toLowerCase() === s.name.toLowerCase()),
  );

  async function createStarters() {
    setBusy(true);
    const { error } = await supabase.from("containers").insert(missing);
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    await qc.invalidateQueries({ queryKey: ["containers"] });
    toast.success(`Created ${missing.map((m) => m.name).join(", ")}`);
  }

  return (
    <AppShell header={<TopBar left="Vault // binders" right={`${containers.length} total`} />}>
      <div className="space-y-4 px-4 pt-5 animate-rise">
        <Link
          to="/vault"
          className="font-mono text-[11px] uppercase tracking-[0.15em] text-muted-foreground"
        >
          ← Vault
        </Link>
        {missing.length > 0 && (
          <Panel>
            <p className="text-sm font-semibold">Quick start</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Create {missing.map((m) => m.name).join(", ")} in one tap. A card can live in several
              at once.
            </p>
            <Button className="mt-3 w-full" disabled={busy} onClick={createStarters}>
              <Plus /> Create {missing.length} binder{missing.length === 1 ? "" : "s"}
            </Button>
          </Panel>
        )}
        {containers.length === 0 && missing.length === 0 && (
          <p className="text-sm text-muted-foreground">No binders yet.</p>
        )}
        <div className="grid grid-cols-2 gap-3">
          {containers.map((b) => {
            const Icon = containerIcon(b.type);
            const ids = links.filter((l) => l.container_id === b.id).map((l) => l.card_id);
            const value = ids.reduce(
              (s, id) => s + (Number(byId.get(id)?.estimated_value) || 0),
              0,
            );
            const shared = shares.some((share) => share.container_id === b.id);
            return (
              <div key={b.id} className="relative min-w-0">
                <button
                  onClick={() => setOpen(b)}
                  className="h-full w-full rounded-[10px] border border-border bg-surface p-3 pr-10 text-left hover:border-primary"
                >
                  <Icon className="size-5 text-primary" />
                  <p className="mt-2 truncate text-sm font-semibold">{b.name}</p>
                  <p className="font-mono text-[11px] text-muted-foreground">
                    {ids.length} card{ids.length === 1 ? "" : "s"} · {usd(value)}
                  </p>
                  {shared && (
                    <p className="mt-2 font-mono text-[9px] uppercase tracking-wider text-primary">
                      Link sharing on
                    </p>
                  )}
                </button>
                <button
                  aria-label={`Share ${b.name}`}
                  title={`Share ${b.name}`}
                  onClick={() => setShareOpen(b)}
                  className={`absolute right-2 top-2 grid size-8 place-items-center rounded-[8px] border ${shared ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground"}`}
                >
                  <Share2 className="size-4" />
                </button>
              </div>
            );
          })}
        </div>
        <p className="pb-4 font-mono text-[10px] text-muted-foreground">
          Values are AI/market estimates, not sale prices.
        </p>
      </div>
      {open && (
        <OrganizePanel
          binder={open}
          cards={cards}
          inside={new Set(links.filter((l) => l.container_id === open.id).map((l) => l.card_id))}
          onClose={() => setOpen(null)}
        />
      )}
      {shareOpen && (
        <CollectionShareDialog
          container={shareOpen}
          share={shares.find((share) => share.container_id === shareOpen.id)}
          onClose={() => setShareOpen(null)}
        />
      )}
    </AppShell>
  );
}

const QUICK = ["All", "Graded", "Raw"] as const;

function OrganizePanel({
  binder,
  cards,
  inside,
  onClose,
}: {
  binder: Container;
  cards: Card[];
  inside: Set<string>;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [sel, setSel] = useState<Set<string>>(() => new Set(inside));
  const [q, setQ] = useState("");
  const [quick, setQuick] = useState<(typeof QUICK)[number]>("All");
  const [mode, setMode] = useState<"inside" | "add">("inside");
  const [saving, setSaving] = useState(false);
  const Icon = containerIcon(binder.type);
  // Only this binder's cards by default; the rest of the vault appears only in "Add cards".
  const pool = cards.filter((c) => (mode === "inside" ? inside.has(c.id) : !inside.has(c.id)));
  const shown = pool.filter((c) => {
    const graded = !!c.grading_company && !!c.grade;
    if (quick === "Graded" && !graded) return false;
    if (quick === "Raw" && graded) return false;
    const hay = [c.player, c.team, c.year, c.set_name, c.manufacturer, c.notes]
      .join(" ")
      .toLowerCase();
    return q
      .trim()
      .split(/\s+/)
      .every((w) => hay.includes(w.toLowerCase()));
  });
  const toAdd = [...sel].filter((id) => !inside.has(id));
  const toRemove = [...inside].filter((id) => !sel.has(id));
  const toggle = (id: string) =>
    setSel((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const allShown = shown.length > 0 && shown.every((c) => sel.has(c.id));

  async function save() {
    setSaving(true);
    try {
      await addCardsToContainer(binder.id, toAdd);
      if (toRemove.length) await removeCardsFromContainer(binder.id, toRemove);
      await qc.invalidateQueries({ queryKey: ["card_containers"] });
      toast.success(`${binder.name}: +${toAdd.length} / −${toRemove.length}`);
      onClose();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-background/80"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={`Organize ${binder.name}`}
        className="flex max-h-[92vh] w-full max-w-[430px] flex-col rounded-t-[16px] border border-border bg-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border p-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Icon className="size-4 text-primary" /> {binder.name}{" "}
            <span className="font-mono text-[11px] text-muted-foreground">
              {inside.size} card{inside.size === 1 ? "" : "s"}
            </span>
          </h2>
          <button aria-label="Close" onClick={onClose}>
            <X className="size-4" />
          </button>
        </div>
        <div className="space-y-2 p-4 pb-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setMode("inside")}
              className={`rounded-[10px] border px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] ${mode === "inside" ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground"}`}
            >
              In binder ({inside.size})
            </button>
            <button
              onClick={() => setMode("add")}
              className={`rounded-[10px] border px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] ${mode === "add" ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground"}`}
            >
              Add cards ({cards.length - inside.size})
            </button>
          </div>
          <label className="flex h-10 items-center gap-2 rounded-[10px] border border-border bg-background px-3">
            <Search className="size-4 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search player, team, year, set…"
              className="flex-1 bg-transparent text-sm outline-none"
            />
          </label>
          <div className="flex items-center gap-2 overflow-x-auto font-mono text-[10px] uppercase">
            {QUICK.map((f) => (
              <button
                key={f}
                onClick={() => setQuick(f)}
                className={`shrink-0 rounded-full border px-3 py-1.5 ${quick === f ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground"}`}
              >
                {f}
              </button>
            ))}
            <button
              onClick={() =>
                setSel((s) => {
                  const n = new Set(s);
                  shown.forEach((c) =>
                    mode === "inside" || allShown ? n.delete(c.id) : n.add(c.id),
                  );
                  return n;
                })
              }
              className="ml-auto shrink-0 rounded-full border border-dashed border-border px-3 py-1.5 text-muted-foreground"
            >
              {mode === "inside"
                ? `Remove shown (${shown.length})`
                : allShown
                  ? "Clear shown"
                  : `Select shown (${shown.length})`}
            </button>
          </div>
          <p className="font-mono text-[10px] text-muted-foreground">
            {mode === "inside"
              ? "Untick a card to take it out of this binder."
              : "Tick a card to put it in this binder."}
          </p>
        </div>
        <div className="flex-1 space-y-2 overflow-y-auto px-4">
          {shown.length === 0 && (
            <p className="py-6 text-center font-mono text-xs text-muted-foreground">
              {mode === "inside"
                ? "This binder is empty. Tap Add cards to put cards in it."
                : "No cards left to add."}
            </p>
          )}
          {shown.map((c) => (
            <PickRow key={c.id} card={c} on={sel.has(c.id)} onToggle={() => toggle(c.id)} />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 border-t border-border p-4">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={saving || (!toAdd.length && !toRemove.length)} onClick={save}>
            {saving ? "Saving…" : `Save (+${toAdd.length} / −${toRemove.length})`}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function PickRow({ card: c, on, onToggle }: { card: Card; on: boolean; onToggle: () => void }) {
  const { data: url } = useSignedUrl(c.front_path);
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      onClick={onToggle}
      className={`flex w-full items-center gap-3 rounded-[10px] border p-2 text-left ${on ? "border-primary bg-primary/10" : "border-border"}`}
    >
      <span
        className={`grid size-5 shrink-0 place-items-center rounded border ${on ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}
      >
        {on && <Check className="size-3.5" />}
      </span>
      <div className="h-[56px] w-[40px] shrink-0 overflow-hidden rounded bg-background">
        {url && <img src={url} alt="" className="size-full object-cover" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{c.player}</p>
        <p className="truncate font-mono text-[10px] text-muted-foreground">
          {cardTitle(c)}
          {c.team ? ` · ${c.team}` : ""}
          {c.grade ? ` · ${c.grading_company ?? ""} ${c.grade}` : " · Raw"}
        </p>
      </div>
      <span className="font-mono text-xs">{usd(c.estimated_value)}</span>
    </button>
  );
}
