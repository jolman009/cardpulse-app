import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";

const Container = z.object({
  id: z.uuid(),
  name: z.string(),
  /** binder, box, slab_case or collection; a plain string so a new kind never breaks an installed build. */
  type: z.string(),
  cardCount: z.number(),
});

export const Route = createFileRoute("/api/public/containers")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listContainers",
        output: z.object({ containers: z.array(Container) }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase
            .from("containers")
            .select("id, name, type, card_containers(count)")
            .order("name", { ascending: true })
            .order("id", { ascending: true });
          if (error) throw error;
          return {
            containers: data.map((row) => ({
              id: row.id,
              name: row.name,
              type: row.type,
              cardCount: Number(row.card_containers[0]?.count ?? 0),
            })),
          };
        },
      }),
    ),
  },
});
