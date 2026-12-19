import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { CardDetail, ebayNote } from "@/lib/api-schemas/card";

const LISTINGS = 5;

export const Route = createFileRoute("/api/public/cards/$id/ebay")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "checkCardEbayPrices",
        input: z.object({ id: z.uuid() }),
        output: z.object({
          card: CardDetail,
          note: z.string().nullable(),
          // Asking prices of active listings, never sold prices. All null and count 0 when nothing matched.
          median: z.number().nullable(),
          low: z.number().nullable(),
          high: z.number().nullable(),
          count: z.number(),
          searchUrl: z.string(),
          listings: z.array(
            z.object({
              title: z.string(),
              price: z.number(),
              url: z.string().nullable(),
              condition: z.string().nullable(),
            }),
          ),
        }),
        handler: async ({ input, supabase }) => {
          const { data: card, error } = await supabase
            .from("cards")
            .select("player, year, manufacturer, set_name, card_number, grading_company, grade")
            .eq("id", input.id)
            .maybeSingle();
          if (error) throw error;
          if (!card) throw apiError(404, "Card not found");

          const { ebayAsking } = await import("@/lib/ebay.server");
          let found: Awaited<ReturnType<typeof ebayAsking>>;
          try {
            found = await ebayAsking(card);
          } catch (failure) {
            console.error(
              "phone eBay lookup failed",
              failure instanceof Error ? failure.message : failure,
            );
            throw apiError(502, "eBay prices are not available right now.");
          }

          const { loadCardDetail, saveCardValue } = await import("@/lib/card-detail.server");
          // Like the website, a found median becomes the card's current value, labeled as an asking price.
          const note =
            found.median != null && found.low != null && found.high != null
              ? await saveCardValue(
                  supabase,
                  input.id,
                  found.median,
                  "ebay_asking",
                  ebayNote(found.count, found.low, found.high),
                )
              : null;
          const detail = await loadCardDetail(supabase, input.id);
          if (!detail) throw apiError(404, "Card not found");
          return {
            card: detail,
            note,
            median: found.median,
            low: found.low,
            high: found.high,
            count: found.count,
            searchUrl: found.searchUrl,
            listings: found.comps.slice(0, LISTINGS).map((listing) => ({
              title: listing.title.slice(0, 200),
              price: listing.price,
              url: listing.url,
              condition: listing.condition,
            })),
          };
        },
      }),
    ),
  },
});
