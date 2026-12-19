import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";
import type { CardDetail } from "@/lib/api-schemas/card";
import { valueSourceLabel, verificationLabel } from "@/lib/value-series";

const HISTORY_POINTS = 12;

/** Reads one card as the caller (row-level security applies) with its photos, binders and latest value history. */
export async function loadCardDetail(
  supabase: SupabaseClient<Database>,
  id: string,
): Promise<CardDetail | null> {
  const { data: card, error } = await supabase
    .from("cards")
    .select(
      "id, player, team, year, manufacturer, set_name, card_number, category, condition, grading_company, grade, cert_number, verification, for_trade, purchase_price, estimated_value, value_note, notes, front_path, back_path, created_at",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!card) return null;

  const [history, filed] = await Promise.all([
    supabase
      .from("valuations")
      .select("value, source, recorded_at")
      .eq("card_id", card.id)
      .order("recorded_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(HISTORY_POINTS),
    supabase.from("card_containers").select("containers(id, name, type)").eq("card_id", card.id),
  ]);
  if (history.error) throw history.error;
  if (filed.error) throw filed.error;

  const paths = [card.front_path, card.back_path].filter((path): path is string => Boolean(path));
  const urls = new Map<string, string>();
  if (paths.length > 0) {
    const signed = await supabase.storage.from("card-photos").createSignedUrls(paths, 3600);
    for (const item of signed.data ?? []) {
      if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
    }
  }

  const valueHistory = history.data
    .map((row) => ({
      value: Number(row.value),
      sourceLabel: valueSourceLabel(row.source),
      recordedAt: new Date(row.recorded_at).toISOString(),
    }))
    .reverse();
  const containers = filed.data
    .map((row) => row.containers)
    .filter((container): container is NonNullable<typeof container> => container != null)
    .map((container) => ({ id: container.id, name: container.name, kind: container.type }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return {
    id: card.id,
    player: card.player,
    team: card.team,
    year: card.year,
    manufacturer: card.manufacturer,
    setName: card.set_name,
    cardNumber: card.card_number,
    category: card.category,
    condition: card.condition,
    gradingCompany: card.grading_company,
    grade: card.grade,
    certNumber: card.cert_number,
    verificationLabel: verificationLabel(card.verification),
    forTrade: card.for_trade,
    purchasePrice: card.purchase_price == null ? null : Number(card.purchase_price),
    estimatedValue: card.estimated_value == null ? null : Number(card.estimated_value),
    valueSourceLabel:
      valueHistory.length > 0 ? (valueHistory[valueHistory.length - 1]?.sourceLabel ?? null) : null,
    valueNote: card.value_note,
    notes: card.notes,
    frontPhotoUrl: card.front_path ? (urls.get(card.front_path) ?? null) : null,
    backPhotoUrl: card.back_path ? (urls.get(card.back_path) ?? null) : null,
    containers,
    valueHistory,
    createdAt: new Date(card.created_at).toISOString(),
  };
}

const HISTORY_NOTE = "The value was saved, but its value history could not be updated.";

/**
 * Saves a new current value and appends it to the card's value history with its source. The value is saved first;
 * a history failure is returned as a note, never reported as a complete save or as a failed one.
 */
export async function saveCardValue(
  supabase: SupabaseClient<Database>,
  id: string,
  value: number,
  source: "ai_estimate" | "ebay_asking" | "user",
  note: string | null,
): Promise<string | null> {
  const saved = await supabase
    .from("cards")
    .update({ estimated_value: value, value_note: note })
    .eq("id", id);
  if (saved.error) throw saved.error;
  const history = await supabase.from("valuations").insert({ card_id: id, value, source });
  return history.error ? HISTORY_NOTE : null;
}
