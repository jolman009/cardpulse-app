/** Showcase: what another collector may see when you hand over your phone. Only the fields listed here ever reach the screen. */
import { supabase } from "@/integrations/supabase/client";
import { cardTitle, type Card } from "@/lib/cards";

export type ShowcaseCard = {
  id: string;
  player: string;
  title: string;
  team: string | null;
  cardNumber: string | null;
  category: string;
  grade: string;
  value: number | null;
  frontPath: string | null;
  backPath: string | null;
};

/** Cards marked For Trade, highest value first, without what you paid, notes, value notes or cert numbers. */
export function showcaseCards(cards: Card[]): ShowcaseCard[] {
  return cards
    .filter((c) => c.for_trade)
    .map((c) => ({
      id: c.id,
      player: c.player || "Unknown",
      title: cardTitle(c),
      team: c.team,
      cardNumber: c.card_number,
      category: c.category ?? "Other",
      grade: c.grade ? `${c.grading_company ?? ""} ${c.grade}`.trim() : "Raw",
      value: c.estimated_value == null ? null : Number(c.estimated_value),
      frontPath: c.front_path,
      backPath: c.back_path,
    }))
    .sort((a, b) => (b.value ?? -1) - (a.value ?? -1) || a.player.localeCompare(b.player));
}

export async function setForTrade(cardIds: string[], forTrade: boolean) {
  for (let i = 0; i < cardIds.length; i += 100) {
    const { error } = await supabase.from("cards").update({ for_trade: forTrade }).in("id", cardIds.slice(i, i + 100));
    if (error) throw error;
  }
}
