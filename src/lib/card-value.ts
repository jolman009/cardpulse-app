import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

export type ValueSource = "ai_estimate" | "ebay_asking" | "user";

type Client = SupabaseClient<Database>;

/**
 * Saves a card's current value, the note explaining it and its value-history entry in one database transaction
 * (save_card_value): either all three are saved or none is. Every website and phone value save goes through here.
 */
export async function saveCardValue(
  client: Client,
  cardId: string,
  value: number,
  source: ValueSource,
  note: string | null,
): Promise<void> {
  const { error } = await client.rpc("save_card_value", {
    p_card_id: cardId,
    p_value: value,
    p_source: source,
    ...(note ? { p_note: note } : {}),
  });
  if (error) throw error;
}

/** Clears the current value and its note in one statement. Past value history stays. */
export async function clearCardValue(client: Client, cardId: string): Promise<void> {
  const { error } = await client
    .from("cards")
    .update({ estimated_value: null, value_note: null })
    .eq("id", cardId);
  if (error) throw error;
}

/** Shown when a new card is saved but its first value is not, so nobody re-adds the card. */
export const VALUE_NOT_SAVED =
  "Saved, but its value could not be saved. Add the value from the card's page.";
