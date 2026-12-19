import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { cardSearchFilter } from "@/lib/card-search";

const PAGE_SIZE = 50;
const COLUMNS =
  "id, player, team, year, manufacturer, set_name, card_number, category, grading_company, grade, estimated_value, value_note, for_trade, front_path, created_at" as const;
const IN_CONTAINER = `${COLUMNS}, card_containers!inner(container_id)` as const;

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
        input: z.object({
          offset: z.number().int().min(0).optional(),
          q: z.string().max(100).optional(),
          status: z.enum(["all", "forTrade", "graded", "raw"]).optional(),
          sport: z.string().max(40).optional(),
          containerId: z.uuid().optional(),
          sort: z.enum(["recent", "value", "year", "player"]).optional(),
        }),
        output: z.object({ cards: z.array(Card), total: z.number(), nextOffset: z.number().nullable() }),
        handler: async ({ input, supabase }) => {
          const offset = input.offset ?? 0;
          const plain = () => supabase.from("cards").select(COLUMNS, { count: "exact" });
          // A binder or box is an inner join on its links, so paging and the count stay in the database.
          let query = input.containerId
            ? (supabase
                .from("cards")
                .select(IN_CONTAINER, { count: "exact" })
                .eq("card_containers.container_id", input.containerId) as unknown as ReturnType<typeof plain>)
            : plain();

          const search = input.q ? cardSearchFilter(input.q) : null;
          if (search) query = query.or(search);
          if (input.status === "forTrade") query = query.eq("for_trade", true);
          // The website counts a card as graded when it has a grade.
          if (input.status === "graded") query = query.not("grade", "is", null).neq("grade", "");
          if (input.status === "raw") query = query.or("grade.is.null,grade.eq.");
          if (input.sport === "Other") query = query.or("category.is.null,category.eq.Other");
          else if (input.sport) query = query.eq("category", input.sport);

          const sorted =
            input.sort === "value"
              ? query.order("estimated_value", { ascending: false, nullsFirst: false })
              : input.sort === "year"
                ? query.order("year", { ascending: true, nullsFirst: false })
                : input.sort === "player"
                  ? query.order("player", { ascending: true })
                  : query.order("created_at", { ascending: false });
          const { data, error, count } = await sorted.order("id", { ascending: false }).range(offset, offset + PAGE_SIZE - 1);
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
