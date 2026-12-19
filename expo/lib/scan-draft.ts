// The card being scanned, shared by the Scan screen and its review screen. It lives outside the screens so a scan
// in progress is still there after switching tabs.
import { useSyncExternalStore } from "react";

import type { Photo } from "./photo";
import type { ScanFields } from "./scan-form";

export type ScanDraft = {
  front: Photo | null;
  back: Photo | null;
  /** Null until the card is identified or the person chooses to type it in. */
  fields: ScanFields | null;
  confidence: number | null;
  aiValue: number | null;
  valueNote: string | null;
};

const EMPTY: ScanDraft = { front: null, back: null, fields: null, confidence: null, aiValue: null, valueNote: null };

let draft = EMPTY;
let version = 0;
const listeners = new Set<() => void>();

export function setScanDraft(next: Partial<ScanDraft>) {
  draft = { ...draft, ...next };
  listeners.forEach((listener) => listener());
}

export function resetScanDraft() {
  draft = EMPTY;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useScanDraft(): ScanDraft {
  return useSyncExternalStore(subscribe, () => draft, () => draft);
}

/** Bumped after a card is saved, so the Vault and Home reload when they are next shown. */
export function markVaultChanged() {
  version += 1;
}

export function vaultVersion() {
  return version;
}
