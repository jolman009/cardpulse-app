import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { valueSeries } from "@/lib/value-series";

const CHUNK = 1000;
// The Home chart shows the collection total after each of the latest value updates.
const SERIES_POINTS = 12;

export const Route = createFileRoute("/api/public/vault-summary")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getVaultSummary",
        output: z.object({
          cardCount: z.number(),
          valuedCount: z.number(),
          estimatedTotal: z.number(),
          valueSeries: z.array(z.number()),
        }),
        handler: async ({ supabase }) => {
          let cardCount = 0;
          let valuedCount = 0;
          let estimatedTotal = 0;
          for (let offset = 0; ; offset += CHUNK) {
            const { data, error } = await supabase
              .from("cards")
              .select("id, estimated_value")
              .order("id", { ascending: true })
              .range(offset, offset + CHUNK - 1);
            if (error) throw error;
            for (const row of data) {
              cardCount += 1;
              if (row.estimated_value != null) {
                valuedCount += 1;
                estimatedTotal += Number(row.estimated_value);
              }
            }
            if (data.length === 0) break;
          }
          const series = valueSeries();
          for (let offset = 0; ; offset += CHUNK) {
            const { data, error } = await supabase
              .from("valuations")
              .select("card_id, value")
              .order("recorded_at", { ascending: true })
              .order("id", { ascending: true })
              .range(offset, offset + CHUNK - 1);
            if (error) throw error;
            for (const row of data) series.add({ cardId: row.card_id, value: Number(row.value) });
            if (data.length === 0) break;
          }
          return {
            cardCount,
            valuedCount,
            estimatedTotal: Math.round(estimatedTotal * 100) / 100,
            valueSeries: series.last(SERIES_POINTS),
          };
        },
      }),
    ),
  },
});
