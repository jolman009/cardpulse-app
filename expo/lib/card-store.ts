import { useSyncExternalStore } from "react";

import type { GetCardOutput } from "./api.gen";

// The card screens share what was last loaded, so the edit form opens filled and the details update after a save.
const cards = new Map<string, GetCardOutput>();
const listeners = new Set<() => void>();

export function storeCard(card: GetCardOutput) {
  cards.set(card.id, card);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useStoredCard(id: string): GetCardOutput | null {
  return useSyncExternalStore(subscribe, () => cards.get(id) ?? null, () => cards.get(id) ?? null);
}
