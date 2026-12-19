import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";

const PAGE_SIZE = 50;

const Card = z.object({
  id: z.uuid(),
  player: z.string(),
  team: z.string().nullable(),
  year: z.number().nullable(),
  manufacturer: z.string().nullable(),
  setName: z.string().nullable(),
  cardNumber: z.string().nullable(),
  category: z.string().nullable(),
  gradingCompany: z.string().nullable(),
  grade: z.string().nullable(),
  estimatedValue: z.number().nullable(),
  valueNote: z.string().nullable(),
  forTrade: z.boolean(),
  photoUrl: z.string().nullable(),
  createdAt: z.iso.datetime({ offset: true }),
});

export const Route = createFileRoute("/api/public/cards")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listCards",
        input: z.object({ offset: z.number().int().min(0).optional() }),
        output: z.object({ cards: z.array(Card), total: z.number(), nextOffset: z.number().nullable() }),
        handler: async ({ input, supabase }) => {
          const offset = input.offset ?? 0;
          const { data, error, count } = await supabase
            .from("cards")
            .select(
              "id, player, team, year, manufacturer, set_name, card_number, category, grading_company, grade, estimated_value, value_note, for_trade, front_path, created_at",
              { count: "exact" },
            )
            .order("created_at", { ascending: false })
            .order("id", { ascending: false })
            .range(offset, offset + PAGE_SIZE - 1);
          if (error) throw error;

          const paths = data.map((row) => row.front_path).filter((path): path is string => Boolean(path));
          const urls = new Map<string, string>();
          if (paths.length > 0) {
            const signed = await supabase.storage.from("card-photos").createSignedUrls(paths, 3600);
            for (const item of signed.data ?? []) {
              if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
            }
          }

          const total = count ?? offset + data.length;
          const next = offset + data.length;
          return {
            cards: data.map((row) => ({
              id: row.id,
              player: row.player,
              team: row.team,
              year: row.year,
              manufacturer: row.manufacturer,
              setName: row.set_name,
              cardNumber: row.card_number,
              category: row.category,
              gradingCompany: row.grading_company,
              grade: row.grade,
              estimatedValue: row.estimated_value,
              valueNote: row.value_note,
              forTrade: row.for_trade,
              photoUrl: row.front_path ? (urls.get(row.front_path) ?? null) : null,
              createdAt: new Date(row.created_at).toISOString(),
            })),
            total,
            nextOffset: data.length === PAGE_SIZE && next < total ? next : null,
          };
        },
      }),
    ),
  },
});
