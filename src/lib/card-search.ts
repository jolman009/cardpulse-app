const TEXT_COLUMNS = ["player", "team", "set_name", "manufacturer", "card_number", "category"] as const;

/**
 * The `or` filter that matches a Vault search against the same fields the website searches.
 * Returns null when the text holds nothing searchable.
 */
export function cardSearchFilter(text: string): string | null {
  // Wildcards and the quoting characters would change what the pattern means, so they are dropped.
  const term = text.replace(/[%_\\"]/g, " ").replace(/\s+/g, " ").trim();
  if (!term) return null;
  const parts = TEXT_COLUMNS.map((column) => `${column}.ilike."%${term}%"`);
  if (/^\d{4}$/.test(term)) parts.push(`year.eq.${term}`);
  return parts.join(",");
}
