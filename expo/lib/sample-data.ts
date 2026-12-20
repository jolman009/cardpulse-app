import type { Session } from "@supabase/supabase-js";
import { useGlobalSearchParams } from "expo-router";
import { useEffect, useSyncExternalStore } from "react";
import { Linking } from "react-native";

import * as api from "./api.gen";
import type { GetCardOutput, GetVaultSummaryOutput, ListCardsInput, ListCardsOutput, ListContainersOutput } from "./api.gen";
import { useSession as useRealSession } from "./supabase-auth";

// Sample-data mode, for store screenshots: a link with ?lovable-sample-data=1 turns it on and =0 turns it off.
// While on, the screens that read the collection or the account show the made-up records below instead.
// It lives in memory only (a restart turns it off) and never touches saves, the database or the real session.

let on = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function sampleDataOn(): boolean {
  return on;
}

export function useSampleData(): boolean {
  return useSyncExternalStore(subscribe, sampleDataOn, sampleDataOn);
}

function apply(flag: unknown) {
  const next = flag === "1" ? true : flag === "0" ? false : on;
  if (next === on) return;
  on = next;
  // Screens already on show re-read after this render; the ones about to render read the new value directly.
  queueMicrotask(() => listeners.forEach((listener) => listener()));
}

/** Reads the link's switch. Called once, from the root layout, so every screen under it sees the mode. */
export function useSampleDataLink(): void {
  apply(useGlobalSearchParams()["lovable-sample-data"]);
  // A link the router does not route (another scheme) still carries the switch.
  useEffect(() => {
    const read = (url?: string | null) => apply(/[?&]lovable-sample-data=([01])\b/.exec(url ?? "")?.[1]);
    void Linking.getInitialURL().then(read);
    const subscription = Linking.addEventListener("url", ({ url }) => read(url));
    return () => subscription.remove();
  }, []);
}

const SAMPLE_SESSION = { user: { id: "sample", email: "sam.collector@example.com" } } as unknown as Session;

/** The signed-in account, or a made-up one while sample data is on. */
export function useSession(): { session: Session | null; loading: boolean } {
  const real = useRealSession();
  return useSampleData() ? { session: SAMPLE_SESSION, loading: false } : real;
}

type Card = ListCardsOutput["cards"][number];
interface SampleCard extends Card {
  condition: string | null;
  purchasePrice: number;
  sourceLabel: string;
  history: number[];
  container: string;
}

const PHOTOS = "https://cardpulse.app/__l5e/assets-v1/";

function card(
  n: number,
  photo: string,
  player: string,
  team: string,
  year: number,
  setName: string,
  cardNumber: string,
  category: string,
  grade: string | null,
  purchasePrice: number,
  history: number[],
  sourceLabel: string,
  forTrade = false,
): SampleCard {
  return {
    id: `sample-${n}`,
    player,
    team,
    year,
    manufacturer: setName.split(" ")[0] ?? null,
    setName,
    cardNumber,
    category,
    gradingCompany: grade ? "PSA" : null,
    grade,
    estimatedValue: history[history.length - 1] ?? null,
    valueNote: null,
    forTrade,
    verificationLabel: grade ? "User reported" : "Unverified",
    photoUrl: `${PHOTOS}${photo}/sample-card-${n}.jpg`,
    // The least valuable cards were added last, so "Recently added" differs from "Top holdings".
    createdAt: new Date(Date.UTC(2026, 10, 2 + n * 3)).toISOString(),
    condition: grade ? "Gem Mint" : "Near Mint",
    purchasePrice,
    sourceLabel,
    history,
    container: category,
  };
}

// Every player, team and set here is invented.
const CARDS: SampleCard[] = [
  card(1, "1eed4e96-170c-4649-a36b-5f4971cce3de", "Marcus Delray", "Portland Pines", 2019, "Summit Chrome", "12", "Basketball", "10", 900, [1180, 1320, 1410, 1480], "eBay asking price"),
  card(2, "1aec2b19-9a7a-4a46-86db-d14c781d6c02", "Theo Vance", "Austin Comets", 2021, "Northline Select", "7", "Football", "9", 350, [365, 390, 420], "AI estimate"),
  card(3, "53564202-456d-4c6f-be6f-9df066cb143e", "Rafa Montoya", "Tucson Suns", 2018, "Crestview Heritage", "101", "Baseball", null, 240, [255, 290, 310], "eBay asking price", true),
  card(4, "6e8ab427-4dfd-42bf-8c0d-ca89ee3c7a15", "Jalen Okoro", "Harbor City Tide", 2023, "Summit Chrome", "45", "Basketball", null, 120, [140, 185], "AI estimate"),
  card(5, "12a1fd69-a53b-45e8-b500-442e68784a5a", "Dane Whitlock", "Lakeshore Wolves", 2020, "Northline Prizm", "88", "Football", null, 80, [90, 96], "Your value", true),
  card(6, "3a1c38ec-279c-48b2-a5c2-72d48631046f", "Kenji Arakawa", "Bayview Gulls", 2022, "Crestview Heritage", "33", "Baseball", null, 60, [68, 74.5], "AI estimate"),
  card(7, "c8adad02-df0c-4473-acae-6e00ce70e7a0", "Elijah Brandt", "Red Rock Scorpions", 2017, "Summit Black", "4", "Basketball", null, 45, [52, 58], "AI estimate"),
  card(8, "51ba2a2f-456b-4954-81ad-3c030d7ce760", "Luca Ferrante", "Granite Bay Bison", 2024, "Northline Rookies", "22", "Football", null, 20, [28, 32], "AI estimate"),
];

const CONTAINERS = [
  { id: "sample-basketball", name: "Basketball", type: "binder" },
  { id: "sample-football", name: "Football", type: "box" },
  { id: "sample-baseball", name: "Baseball", type: "binder" },
];

function listed({ condition: _c, purchasePrice: _p, sourceLabel: _s, history: _h, container: _b, ...rest }: SampleCard): Card {
  return rest;
}

function sampleCards(input: ListCardsInput): ListCardsOutput {
  const q = input.q?.toLowerCase();
  const container = CONTAINERS.find((entry) => entry.id === input.containerId)?.name;
  const cards = CARDS.filter(
    (entry) =>
      (!q || [entry.player, entry.team, entry.setName].some((text) => text?.toLowerCase().includes(q))) &&
      (!input.sport || entry.category === input.sport) &&
      (!input.containerId || entry.container === container) &&
      (input.status === "forTrade" ? entry.forTrade : input.status === "graded" ? !!entry.grade : input.status === "raw" ? !entry.grade : true),
  ).sort((a, b) =>
    input.sort === "value"
      ? (b.estimatedValue ?? 0) - (a.estimatedValue ?? 0)
      : input.sort === "year"
        ? (b.year ?? 0) - (a.year ?? 0)
        : input.sort === "player"
          ? a.player.localeCompare(b.player)
          : b.createdAt.localeCompare(a.createdAt),
  );
  return { cards: cards.slice(0, input.limit ?? cards.length).map(listed), total: cards.length, nextOffset: null };
}

function sampleCard(id: string): GetCardOutput {
  const found = CARDS.find((entry) => entry.id === id) ?? CARDS[0]!;
  return {
    ...listed(found),
    condition: found.condition,
    certNumber: null,
    purchasePrice: found.purchasePrice,
    valueSourceLabel: found.sourceLabel,
    notes: "Picked up at a local card show.",
    frontPhotoUrl: found.photoUrl,
    backPhotoUrl: null,
    containers: CONTAINERS.filter((entry) => entry.name === found.container).map(({ id: containerId, name, type }) => ({ id: containerId, name, kind: type })),
    valueHistory: found.history.map((value, index) => ({
      value,
      sourceLabel: index === found.history.length - 1 ? found.sourceLabel : "AI estimate",
      recordedAt: new Date(Date.UTC(2026, 6 + index * 2, 12)).toISOString(),
    })),
  };
}

function sampleSummary(): GetVaultSummaryOutput {
  const estimatedTotal = CARDS.reduce((sum, entry) => sum + (entry.estimatedValue ?? 0), 0);
  return {
    cardCount: CARDS.length,
    valuedCount: CARDS.length,
    estimatedTotal,
    valueSeries: [1890, 1925, 1960, 2040, 2075, 2190, 2260, 2310, 2420, 2515, 2590, estimatedTotal],
  };
}

// The collection reads the screens use: the real operations, or the made-up records while sample data is on.
export const listCards = (input: ListCardsInput = {}): Promise<ListCardsOutput> => (on ? Promise.resolve(sampleCards(input)) : api.listCards(input));
export const getCard = (input: { id: string }): Promise<GetCardOutput> => (on ? Promise.resolve(sampleCard(input.id)) : api.getCard(input));
export const getVaultSummary = (): Promise<GetVaultSummaryOutput> => (on ? Promise.resolve(sampleSummary()) : api.getVaultSummary());
export const listContainers = (): Promise<ListContainersOutput> =>
  on
    ? Promise.resolve({ containers: CONTAINERS.map((entry) => ({ ...entry, cardCount: CARDS.filter((owned) => owned.container === entry.name).length })) })
    : api.listContainers();
