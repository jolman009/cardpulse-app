import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { CardChange } from "@/lib/api-schemas/card";

export const Route = createFileRoute("/api/public/cards/$id/estimate")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "refreshCardEstimate",
        input: z.object({ id: z.uuid() }),
        output: CardChange,
        handler: async ({ input, supabase }) => {
          const { data: card, error } = await supabase
            .from("cards")
            .select(
              "player, team, year, manufacturer, set_name, card_number, condition, grading_company, grade",
            )
            .eq("id", input.id)
            .maybeSingle();
          if (error) throw error;
          if (!card) throw apiError(404, "Card not found");

          const { lighterValuation } = await import("@/lib/valuation.server");
          let result: Awaited<ReturnType<typeof lighterValuation>>;
          try {
            result = await lighterValuation(card);
          } catch (failure) {
            const message = failure instanceof Error ? failure.message : "";
            if (message.startsWith("Too many requests"))
              throw apiError(429, "Too many requests. Try again in a moment.");
            if (message.startsWith("AI credits"))
              throw apiError(402, "AI estimates are paused for this account.");
            throw apiError(502, "The AI estimate did not come back.");
          }
          if (result.estimated_value == null)
            throw apiError(422, "No estimate is available for this card.");

          const { loadCardDetail, saveCardValue } = await import("@/lib/card-detail.server");
          const value = Math.round(result.estimated_value * 100) / 100;
          const note = await saveCardValue(
            supabase,
            input.id,
            value,
            "ai_estimate",
            result.value_note,
          );
          const detail = await loadCardDetail(supabase, input.id);
          if (!detail) throw apiError(404, "Card not found");
          return { card: detail, note };
        },
      }),
    ),
  },
});
