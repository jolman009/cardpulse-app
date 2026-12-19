// Pure matching rule shared by the website's saves and the phone app's save operation.
export type SportContainer = { id: string; name: string; type: string };

export const FILED_SPORTS = ["basketball", "football", "baseball"];

export function findSportContainer<T extends SportContainer>(category: string | null, containers: T[]): T | null {
  const sport = category?.trim().toLowerCase();
  if (!sport || !FILED_SPORTS.includes(sport)) return null;
  const matches = containers.filter((c) => c.name.trim().toLowerCase() === sport);
  const binders = matches.filter((c) => c.type === "binder");
  const candidates = binders.length ? binders : matches.filter((c) => c.type === "box");
  // Do not guess when a collector has multiple equally suitable containers.
  return candidates.length === 1 ? (candidates[0] ?? null) : null;
}
