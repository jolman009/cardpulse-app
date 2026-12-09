import { queryOptions } from "@tanstack/react-query";
import type { ContainerType } from "@/lib/containers";
import type { Verification } from "@/lib/cards";
import { getSharedCollection } from "@/lib/sharing.functions";

export type SharedCard = {
  id: string;
  player: string;
  team: string | null;
  year: number | null;
  manufacturer: string | null;
  set_name: string | null;
  card_number: string | null;
  condition: string | null;
  grading_company: string | null;
  grade: string | null;
  category: string | null;
  estimated_value: number | null;
  verification: Verification;
  front_url: string | null;
};

export type SharedCollection = {
  name: string;
  type: ContainerType;
  card_count: number;
  cards: SharedCard[];
};

export const PUBLIC_APP_URL = "https://cardpulse.app";
export const collectionShareUrl = (token: string) =>
  `${PUBLIC_APP_URL}/collection/${encodeURIComponent(token)}`;

export function sharedCollectionValue(cards: Pick<SharedCard, "estimated_value">[]) {
  return cards.reduce((total, card) => total + (card.estimated_value ?? 0), 0);
}

export const sharedCollectionQuery = (token: string) =>
  queryOptions({
    queryKey: ["shared-collection", token],
    queryFn: () => getSharedCollection({ data: { token } }),
    staleTime: 30_000,
  });
