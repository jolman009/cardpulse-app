import type React from "react";
import { createFileRoute, Link, useRouteContext } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { Crop, Download, RefreshCw, LayoutGrid, List, Pencil, CheckSquare, ArrowLeftRight, FolderPlus, FolderMinus, Settings2, Check } from "lucide-react";
import { ContainerPicker } from "@/components/container-picker";
import { cardContainersQuery, containersQuery, containerIcon, removeCardsFromContainer } from "@/lib/containers";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PhotoCropper } from "@/components/photo-cropper";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useMemo, useState } from "react";
import { AppShell, TopBar } from "@/components/app-shell";
import { SPORTS, cardsQuery, cardTitle, usd, useSignedUrl, uploadPhoto, type Card } from "@/lib/cards";
import { cardsToCsv } from "@/lib/csv";
import { deliverFile } from "@/lib/download";
import { setForTrade } from "@/lib/showcase";
import { QuickValue } from "@/components/quick-value";
import { BatchRefresh } from "@/components/batch-refresh";
import { allValuationsQuery } from "@/lib/cards";
import { freshnessOf, lastValuedMap, FRESHNESS_CLASS, FRESHNESS_LABEL, type Freshness } from "@/lib/freshness";
import { useWebMCP } from "use-webmcp-tool";
import { runWebMCPTool } from "@/lib/webmcp-telemetry";

export const Route = createFileRoute("/_authenticated/vault")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Vault — CardPulse" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "description", content: "Search, filter and sort your sports card inventory." },
      { property: "og:title", content: "Vault — CardPulse" },
      { property: "og:description", content: "Your full sports card inventory." },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(cardsQuery), context.queryClient.ensureQueryData(allValuationsQuery), context.queryClient.ensureQueryData(containersQuery), context.queryClient.ensureQueryData(cardContainersQuery)]),
  component: Vault,
});

const FILTERS = ["All", "For trade", "Graded", "Raw", "Unverified", "Needs refresh"] as const;
const SORTS = { value: "Value", recent: "Recent", year: "Year", player: "Player" } as const;
const NO_ARGS_SCHEMA = { type: "object", properties: {}, additionalProperties: false };
const VAULT_VIEW_SCHEMA = {
  type: "object",
  properties: {
    query: { type: "string", description: "Search player, team, set, manufacturer, year or card number." },
    filter: { type: "string", enum: FILTERS, description: "Which inventory group to show." },
    sport: { type: "string", enum: ["All", ...SPORTS], description: "Which sport to show." },
    sort: { type: "string", enum: Object.keys(SORTS), description: "How to order the visible cards." },
  },
  additionalProperties: false,
};
const READ_UNTRUSTED = { readOnlyHint: true, untrustedContentHint: true };
type VaultViewArgs = { query?: unknown; filter?: unknown; sport?: unknown; sort?: unknown };

function Vault() {
  const { data: cards } = useSuspenseQuery(cardsQuery);
  const { data: vals } = useSuspenseQuery(allValuationsQuery);
  const fresh = useMemo(() => {
    const m = lastValuedMap(vals);
    return new Map(cards.map((c) => [c.id, freshnessOf(m.get(c.id))] as const));
  }, [cards, vals]);
  const { data: containers } = useSuspenseQuery(containersQuery);
  const { data: links } = useSuspenseQuery(cardContainersQuery);
  const qc = useQueryClient();
  const [box, setBox] = useState<string>("all");
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [picker, setPicker] = useState<null | "manage" | "add">(null);
  const inBox = useMemo(() => new Set(links.filter((l) => l.container_id === box).map((l) => l.card_id)), [links, box]);
  const countIn = (id: string) => links.filter((l) => l.container_id === id).length;
  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const endSelect = () => { setSelecting(false); setSelected(new Set()); };
  async function removeFromBox() {
    try {
      await removeCardsFromContainer(box, [...selected]);
      await qc.invalidateQueries({ queryKey: ["card_containers"] });
      toast.success(`Removed ${selected.size} card${selected.size === 1 ? "" : "s"}`);
      endSelect();
    } catch (e) { toast.error((e as Error).message); }
  }
  const allForTrade = selected.size > 0 && cards.filter((c) => selected.has(c.id)).every((c) => c.for_trade);
  async function markTrade() {
    const on = !allForTrade;
    try {
      await setForTrade([...selected], on);
      await qc.invalidateQueries({ queryKey: ["cards"] });
      toast.success(`${selected.size} card${selected.size === 1 ? "" : "s"} ${on ? "marked for trade" : "no longer for trade"}`);
      endSelect();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Could not update your cards."); }
  }
  const [refreshing, setRefreshing] = useState(false);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [sport, setSport] = useState<string>("All");
  const [sort, setSort] = useState<keyof typeof SORTS>("value");
  const [view, setView] = useState<"grid" | "list">("grid");
  useEffect(() => {
    const saved = window.localStorage.getItem("dv-vault-view");
    if (saved === "grid" || saved === "list") setView(saved);
  }, []);
  function applyVaultView(args: VaultViewArgs) {
    if (args.query !== undefined && typeof args.query !== "string") throw new Error("query must be text.");
    if (args.filter !== undefined && (typeof args.filter !== "string" || !(FILTERS as readonly string[]).includes(args.filter))) {
      throw new Error(`Unknown filter; expected ${FILTERS.join(", ")}.`);
    }
    if (args.sport !== undefined && (typeof args.sport !== "string" || !["All", ...SPORTS].includes(args.sport as "All" | (typeof SPORTS)[number]))) {
      throw new Error(`Unknown sport; expected ${["All", ...SPORTS].join(", ")}.`);
    }
    if (args.sort !== undefined && (typeof args.sort !== "string" || !Object.keys(SORTS).includes(args.sort))) {
      throw new Error(`Unknown sort; expected ${Object.keys(SORTS).join(", ")}.`);
    }
    if (args.query !== undefined) setQ(args.query as string);
    if (args.filter !== undefined) setFilter(args.filter as (typeof FILTERS)[number]);
    if (args.sport !== undefined) setSport(args.sport as string);
    if (args.sort !== undefined) setSort(args.sort as keyof typeof SORTS);
  }
  const changeView = (v: "grid" | "list") => {
    setView(v);
    window.localStorage.setItem("dv-vault-view", v);
  };
  const exportCsv = () => {
    if (!list.length) {
      toast.error("Nothing to export yet.");
      return;
    }
    const blob = new Blob([cardsToCsv(list)], { type: "text/csv;charset=utf-8" });
    void deliverFile(blob, `cardpulse-${new Date().toISOString().slice(0, 10)}.csv`);
    toast.success(`Exported ${list.length} card${list.length === 1 ? "" : "s"}`);
  };

  const list = useMemo(() => {
    const s = q.toLowerCase();
    return cards
      .filter((c) =>
        !s || [c.player, c.team, c.set_name, c.manufacturer, c.year, c.card_number, c.category].some((v) => String(v ?? "").toLowerCase().includes(s)),
      )
      .filter((c) => box === "all" || inBox.has(c.id))
      .filter((c) => sport === "All" || (c.category ?? "Other") === sport)
      .filter((c) =>
        filter === "All" ? true : filter === "For trade" ? c.for_trade : filter === "Graded" ? !!c.grade : filter === "Raw" ? !c.grade : filter === "Unverified" ? c.verification === "unverified" : fresh.get(c.id) !== "fresh",
      )
      .sort((a, b) =>
        sort === "value"
          ? Number(b.estimated_value ?? 0) - Number(a.estimated_value ?? 0)
          : sort === "year"
            ? (a.year ?? 9999) - (b.year ?? 9999)
            : sort === "player"
              ? a.player.localeCompare(b.player)
              : b.created_at.localeCompare(a.created_at),
      );
  }, [cards, q, filter, sport, sort, fresh, box, inBox]);
  const stale = list.filter((c) => fresh.get(c.id) !== "fresh");

  useWebMCP({
    name: "list_visible_cards",
    description: "List the cards currently visible in the Vault, respecting its active search, filters and sort.",
    inputSchema: NO_ARGS_SCHEMA,
    annotations: READ_UNTRUSTED,
    execute: () => runWebMCPTool("list_visible_cards", () => {
      if (!list.length) return "No cards match the current Vault view.";
      const lines = list.slice(0, 25).map((card) =>
        `${card.id}: ${card.player} — ${cardTitle(card)} — ${card.grade ? `${card.grading_company ?? "Graded"} ${card.grade}` : "Raw"} — ${usd(card.estimated_value == null ? null : Number(card.estimated_value))} estimated`,
      );
      return `${list.length} card${list.length === 1 ? "" : "s"} shown${list.length > 25 ? "; first 25 listed" : ""}.\n${lines.join("\n")}`;
    }),
  });

  useWebMCP({
    name: "filter_vault",
    description: "Change the Vault search, inventory filter, sport filter or sort order without modifying any cards.",
    inputSchema: VAULT_VIEW_SCHEMA,
    execute: (args: VaultViewArgs) => runWebMCPTool("filter_vault", () => {
      applyVaultView(args);
      return "Vault view updated.";
    }),
  });

  return (
    <AppShell header={<TopBar left="Vault // inventory" right={`${list.length}/${cards.length}`} />}>
      <div className="space-y-3 px-4 pt-4">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <input
            value={q}
            onChange={(e) => applyVaultView({ query: e.target.value })}
            placeholder="Search player, team, set…"
            className="h-11 rounded-[10px] border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
          />
          <div className="flex gap-2">
            <select
              value={sort}
              onChange={(e) => applyVaultView({ sort: e.target.value })}
              className="h-11 rounded-[10px] border border-border bg-surface px-2 font-mono text-[11px] uppercase outline-none"
            >
              {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k} className="bg-background">{v}</option>)}
            </select>
            <div className="flex h-11 items-center rounded-[10px] border border-border bg-surface" role="group" aria-label="Inventory view">
              <button
                onClick={() => changeView("grid")}
                aria-label="Grid view"
                aria-pressed={view === "grid"}
                className={`grid size-9 place-items-center rounded-[8px] ${view === "grid" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
              >
                <LayoutGrid className="size-4" />
              </button>
              <button
                onClick={() => changeView("list")}
                aria-label="List view"
                aria-pressed={view === "list"}
                className={`grid size-9 place-items-center rounded-[8px] ${view === "list" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
              >
                <List className="size-4" />
              </button>
            </div>
          </div>
        </div>
        <div className="flex gap-2 overflow-x-auto font-mono text-[11px] uppercase">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => applyVaultView({ filter: f })}
              className={`shrink-0 rounded-full border px-3 py-1.5 ${filter === f ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground"}`}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="flex gap-2 overflow-x-auto font-mono text-[11px] uppercase">
          {["All", ...SPORTS].map((f) => (
            <button
              key={f}
              onClick={() => applyVaultView({ sport: f })}
              className={`shrink-0 rounded-full border px-3 py-1.5 ${sport === f ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground"}`}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="flex gap-2 overflow-x-auto font-mono text-[11px] uppercase">
          <button onClick={() => setBox("all")} className={`shrink-0 rounded-full border px-3 py-1.5 ${box === "all" ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground"}`}>All cards</button>
          {containers.map((b) => {
            const Icon = containerIcon(b.type);
            return (
              <button key={b.id} onClick={() => setBox(b.id)} className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 normal-case ${box === b.id ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground"}`}>
                <Icon className="size-3.5" />{b.name} <span className="opacity-70">{countIn(b.id)}</span>
              </button>
            );
          })}
          <button onClick={() => setPicker("manage")} aria-label="Manage binders and boxes" className="flex shrink-0 items-center gap-1.5 rounded-full border border-dashed border-border px-3 py-1.5 text-muted-foreground">
            <Settings2 className="size-3.5" /> Manage
          </button>
          <Link to="/binders" className="flex shrink-0 items-center gap-1.5 rounded-full border border-primary px-3 py-1.5 text-primary">
            Binders view →
          </Link>
        </div>
        {picker && <ContainerPicker cardIds={picker === "add" ? [...selected] : undefined} onClose={() => setPicker(null)} onDone={endSelect} />}
        {refreshing && <BatchRefresh cards={stale} onClose={() => setRefreshing(false)} />}
        {selecting ? (
          <div className="sticky top-0 z-20 flex flex-wrap items-center gap-2 rounded-[10px] border border-primary bg-surface p-2">
            <span className="font-mono text-[11px] uppercase">{selected.size} selected</span>
            <button className="font-mono text-[11px] uppercase text-primary" onClick={() => setSelected(selected.size === list.length ? new Set() : new Set(list.map((c) => c.id)))}>
              {selected.size === list.length ? "None" : "All"}
            </button>
            <div className="ml-auto flex gap-2">
              {box !== "all" && <Button size="sm" variant="secondary" disabled={!selected.size} onClick={removeFromBox}><FolderMinus /> Remove</Button>}
              <Button size="sm" variant="secondary" disabled={!selected.size} onClick={markTrade}><ArrowLeftRight /> {allForTrade ? "Not for trade" : "For trade"}</Button>
              <Button size="sm" disabled={!selected.size} onClick={() => setPicker("add")}><FolderPlus /> Add to…</Button>
              <Button size="sm" variant="secondary" onClick={endSelect}>Done</Button>
            </div>
          </div>
        ) : (
          <Button variant="secondary" size="sm" className="w-full" disabled={!list.length} onClick={() => setSelecting(true)}><CheckSquare /> Select cards</Button>
        )}
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" size="sm" onClick={exportCsv}>
            <Download /> Export CSV ({list.length})
          </Button>
          <Button variant="secondary" size="sm" disabled={!stale.length} onClick={() => setRefreshing(true)}>
            <RefreshCw /> Refresh stale ({stale.length})
          </Button>
        </div>
        {list.length === 0 ? (
          <p className="py-10 text-center font-mono text-xs text-muted-foreground">
            {cards.length ? "No cards match." : "Your vault is empty."}
          </p>
        ) : view === "list" ? (
          <div className="space-y-2 pb-4">
            {list.map((c) => <Selectable key={c.id} on={selecting} checked={selected.has(c.id)} onToggle={() => toggle(c.id)}><Row c={c} f={fresh.get(c.id)!} /></Selectable>)}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 pb-4">
            {list.map((c) => <Selectable key={c.id} on={selecting} checked={selected.has(c.id)} onToggle={() => toggle(c.id)}><Tile c={c} f={fresh.get(c.id)!} /></Selectable>)}
          </div>
        )}
      </div>
    </AppShell>
  );
}

function Tile({ c, f }: { c: Card; f: Freshness }) {
  const { data: url } = useSignedUrl(c.front_path);
  const { user } = useRouteContext({ from: "/_authenticated" });
  const qc = useQueryClient();
  const [cropping, setCropping] = useState(false);
  const [quick, setQuick] = useState(false);
  async function saveCrop(photo: string) {
    const front_path = await uploadPhoto(user.id, photo, "front");
    const { error } = await supabase.from("cards").update({ front_path }).eq("id", c.id);
    if (error) throw error;
    await qc.invalidateQueries({ queryKey: ["cards"] });
    setCropping(false);
    toast.success("Card photo cropped");
  }
  return (
    <div className="relative min-w-0">
      {cropping && url && <PhotoCropper src={url} onClose={() => setCropping(false)} onSave={saveCrop} />}
      {quick && <QuickValue card={c} onClose={() => setQuick(false)} />}
      <Button variant="secondary" size="icon" title="Quick edit value" aria-label={`Quick edit ${c.player} value`} className="absolute left-3 top-3 z-10" onClick={() => setQuick(true)}><Pencil /></Button>
      {url && <Button variant="secondary" size="icon" title="Crop card photo" aria-label={`Crop ${c.player} photo`} className="absolute right-3 top-3 z-10" onClick={() => setCropping(true)}><Crop /></Button>}
    <Link to="/card/$id" params={{ id: c.id }} className="block rounded-[10px] border border-border bg-surface p-2">
      <div className="relative aspect-[5/7] overflow-hidden rounded-[6px] bg-surface2">
        {url ? <img src={url} alt={c.player} loading="lazy" className="size-full object-contain" /> : (
          <span className="absolute inset-0 grid place-items-center font-mono text-[10px] text-muted-foreground">{c.year ?? "—"}</span>
        )}
        {c.for_trade && <span className="absolute bottom-1 left-1 rounded-full border border-primary bg-background/85 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-primary">For trade</span>}
      </div>
      <div className="mt-2 truncate text-[12px] font-semibold">{c.player || "Unknown"}</div>
      <div className="truncate text-[11px] text-muted-foreground">{cardTitle(c)}</div>
      <div className="mt-1 flex items-center justify-between font-mono text-[10px]">
        <span className="text-primary"><span title={`Value ${FRESHNESS_LABEL[f].toLowerCase()}`} aria-label={`Value ${FRESHNESS_LABEL[f]}`} className={`mr-1 inline-block size-1.5 rounded-full align-middle ${FRESHNESS_CLASS[f]}`} />{usd(c.estimated_value == null ? null : Number(c.estimated_value), true)}</span>
        <span className="text-muted-foreground">{c.grade ? `${c.grading_company ?? ""} ${c.grade}` : "Raw"}</span>
      </div>
    </Link>
    </div>
  );
}

function Row({ c, f }: { c: Card; f: Freshness }) {
  const { data: url } = useSignedUrl(c.front_path);
  const [quick, setQuick] = useState(false);
  return (
    <div className="flex items-center gap-2">
    {quick && <QuickValue card={c} onClose={() => setQuick(false)} />}
    <Link to="/card/$id" params={{ id: c.id }} className="flex min-w-0 flex-1 items-center gap-3 rounded-[10px] border border-border bg-surface p-2">
      <div className="h-[66px] w-[47px] shrink-0 overflow-hidden rounded-[6px] bg-surface2">
        {url ? <img src={url} alt={c.player} loading="lazy" className="size-full object-contain" /> : (
          <span className="grid size-full place-items-center font-mono text-[10px] text-muted-foreground">{c.year ?? "—"}</span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13px] font-semibold">{c.player || "Unknown"}</div>
        <div className="truncate text-[11px] text-muted-foreground">{cardTitle(c)}</div>
        <div className="mt-1 flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
          <span>{c.category ?? "Other"}</span>
          <span className="text-border">|</span>
          <span>{c.grade ? `${c.grading_company ?? ""} ${c.grade}` : "Raw"}</span>
          {c.verification === "graded" && <span className="text-primary">✓</span>}
          {c.for_trade && <><span className="text-border">|</span><span className="text-primary">For trade</span></>}
        </div>
      </div>
      <div className="shrink-0 text-right font-mono text-[10px]">
        <div className="text-[12px] text-primary"><span title={`Value ${FRESHNESS_LABEL[f].toLowerCase()}`} aria-label={`Value ${FRESHNESS_LABEL[f]}`} className={`mr-1 inline-block size-1.5 rounded-full align-middle ${FRESHNESS_CLASS[f]}`} />{usd(c.estimated_value == null ? null : Number(c.estimated_value), true)}</div>
        {c.purchase_price != null && (
          <div className="mt-0.5 text-muted-foreground">cost {usd(Number(c.purchase_price), true)}</div>
        )}
      </div>
    </Link>
    <Button variant="secondary" size="icon" title="Quick edit value" aria-label={`Quick edit ${c.player} value`} onClick={() => setQuick(true)}><Pencil /></Button>
    </div>
  );
}

function Selectable({ on, checked, onToggle, children }: { on: boolean; checked: boolean; onToggle: () => void; children: React.ReactNode }) {
  if (!on) return <>{children}</>;
  return (
    <div className="relative min-w-0">
      {children}
      <button
        onClick={onToggle}
        aria-label={checked ? "Deselect card" : "Select card"}
        aria-pressed={checked}
        className={`absolute inset-0 z-20 rounded-[10px] border-2 ${checked ? "border-primary bg-primary/15" : "border-transparent bg-background/30"}`}
      >
        <span className={`absolute right-2 top-2 grid size-6 place-items-center rounded-full border ${checked ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface"}`}>
          {checked && <Check className="size-4" />}
        </span>
      </button>
    </div>
  );
}
