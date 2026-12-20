import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPatch, withoutUndefined } from "@/lib/api-route";
import { CardChange, CardDetail, CardEdit, valueEdit } from "@/lib/api-schemas/card";

export const Route = createFileRoute("/api/public/cards/$id")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getCard",
        input: z.object({ id: z.uuid() }),
        output: CardDetail,
        handler: async ({ input, supabase }) => {
          const { loadCardDetail } = await import("@/lib/card-detail.server");
          const card = await loadCardDetail(supabase, input.id);
          if (!card) throw apiError(404, "Card not found");
          return card;
        },
      }),
      apiPatch({
        name: "updateCard",
        input: CardEdit,
        output: CardChange,
        handler: async ({ input, supabase }) => {
          const { loadCardDetail } = await import("@/lib/card-detail.server");
          const { clearCardValue, saveCardValue } = await import("@/lib/card-value");
          const current = await supabase
            .from("cards")
            .select("id, estimated_value")
            .eq("id", input.id)
            .maybeSingle();
          if (current.error) throw current.error;
          if (!current.data) throw apiError(404, "Card not found");
          const saved =
            current.data.estimated_value == null ? null : Number(current.data.estimated_value);
          const value = valueEdit(saved, input.estimatedValue);

          const blank = (text: string | null | undefined) =>
            text === undefined ? undefined : text || null;
          const changes = withoutUndefined({
            player: input.player,
            team: blank(input.team),
            year: input.year,
            manufacturer: blank(input.manufacturer),
            set_name: blank(input.setName),
            card_number: blank(input.cardNumber),
            condition: blank(input.condition),
            grading_company: blank(input.gradingCompany),
            grade: blank(input.grade),
            cert_number: blank(input.certNumber),
            category: input.category,
            purchase_price: input.purchasePrice,
            notes: blank(input.notes),
            for_trade: input.forTrade,
          });
          if (Object.keys(changes).length > 0) {
            const { error } = await supabase.from("cards").update(changes).eq("id", input.id);
            if (error) throw error;
          }
          // A typed amount is the collector's own value, so the earlier AI or eBay explanation no longer applies.
          // The value and its history entry are saved together, so there is no partial save to report.
          if (value === "set" && input.estimatedValue != null)
            await saveCardValue(supabase, input.id, input.estimatedValue, "user", null);
          // Clearing a value also drops the explanation that went with it; its past history stays.
          if (value === "clear") await clearCardValue(supabase, input.id);
          const note = null;

          const card = await loadCardDetail(supabase, input.id);
          if (!card) throw apiError(404, "Card not found");
          return { card, note };
        },
      }),
    ),
  },
});
