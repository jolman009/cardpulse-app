import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { IdentifiedCard, toIdentifiedCard } from "@/lib/api-schemas/scan";

const Photo = z.string().max(6_000_000).startsWith("data:image/");

export const Route = createFileRoute("/api/public/scan-identify")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "identifyCardPhotos",
        input: z.object({ front: Photo, back: Photo.nullable().optional() }),
        output: IdentifiedCard,
        handler: async ({ input }) => {
          const { identifyCardPhotos } = await import("@/lib/identification.server");
          try {
            // The phone's review screen has no parallel picker, so it does not pay for that output.
            return toIdentifiedCard(await identifyCardPhotos({ front: input.front, back: input.back ?? null, variations: false }));
          } catch (error) {
            const message = error instanceof Error ? error.message : "";
            if (message.startsWith("Too many requests")) throw apiError(429, "Too many requests. Try again in a moment.");
            if (message.startsWith("AI credits")) throw apiError(402, "Card reading is paused for this account.");
            throw error;
          }
        },
      }),
    ),
  },
});
