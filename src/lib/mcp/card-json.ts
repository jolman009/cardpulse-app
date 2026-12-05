import type { Database } from "@/integrations/supabase/types";

export type CardRow = Database["public"]["Tables"]["cards"]["Row"];

export function toCardJson(card: CardRow) {
  return {
    id: card.id,
    player: card.player,
    team: card.team,
    year: card.year,
    manufacturer: card.manufacturer,
    set_name: card.set_name,
    card_number: card.card_number,
    sport: card.category ?? "Other",
    condition: card.condition,
    grading_company: card.grading_company,
    grade: card.grade,
    cert_number: card.cert_number,
    purchase_price: card.purchase_price,
    estimated_value: card.estimated_value,
    value_note: card.value_note,
    verification: card.verification,
    created_at: card.created_at,
    updated_at: card.updated_at,
  };
}
