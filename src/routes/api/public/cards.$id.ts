import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { valueSourceLabel, verificationLabel } from "@/lib/value-series";

const HISTORY_POINTS = 12;
const text = z.string().nullable();

const CardDetail = z.object({
  id: z.uuid(),
  player: z.string(),
  team: text,
  year: z.number().nullable(),
  manufacturer: text,
  setName: text,
  cardNumber: text,
  category: text,
  condition: text,
  gradingCompany: text,
  grade: text,
  certNumber: text,
  verificationLabel: z.string(),
  forTrade: z.boolean(),
  purchasePrice: z.number().nullable(),
  estimatedValue: z.number().nullable(),
  // Where the current value came from, e.g. "AI estimate"; null when the card has no value history.
  valueSourceLabel: text,
  valueNote: text,
  notes: text,
  frontPhotoUrl: text,
  backPhotoUrl: text,
  // Names of the binders and boxes the card is filed in.
  containers: z.array(z.object({ id: z.uuid(), name: z.string(), kind: z.string() })),
  // Oldest first, the latest saved values for this card.
  valueHistory: z.array(z.object({ value: z.number(), sourceLabel: z.string(), recordedAt: z.iso.datetime({ offset: true }) })),
  createdAt: z.iso.datetime({ offset: true }),
});

export const Route = createFileRoute("/api/public/cards/$id")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getCard",
        input: z.object({ id: z.uuid() }),
        output: CardDetail,
        handler: async ({ input, supabase }) => {
          const { data: card, error } = await supabase
            .from("cards")
            .select(
              "id, player, team, year, manufacturer, set_name, card_number, category, condition, grading_company, grade, cert_number, verification, for_trade, purchase_price, estimated_value, value_note, notes, front_path, back_path, created_at",
            )
            .eq("id", input.id)
            .maybeSingle();
          if (error) throw error;
          if (!card) throw apiError(404, "Card not found");

          const [history, filed] = await Promise.all([
            supabase
              .from("valuations")
              .select("value, source, recorded_at")
              .eq("card_id", card.id)
              .order("recorded_at", { ascending: false })
              .order("id", { ascending: false })
              .limit(HISTORY_POINTS),
            supabase.from("card_containers").select("containers(id, name, type)").eq("card_id", card.id),
          ]);
          if (history.error) throw history.error;
          if (filed.error) throw filed.error;

          const paths = [card.front_path, card.back_path].filter((path): path is string => Boolean(path));
          const urls = new Map<string, string>();
          if (paths.length > 0) {
            const signed = await supabase.storage.from("card-photos").createSignedUrls(paths, 3600);
            for (const item of signed.data ?? []) {
              if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
            }
          }

          const valueHistory = history.data
            .map((row) => ({
              value: Number(row.value),
              sourceLabel: valueSourceLabel(row.source),
              recordedAt: new Date(row.recorded_at).toISOString(),
            }))
            .reverse();
          const containers = filed.data
            .map((row) => row.containers)
            .filter((container): container is NonNullable<typeof container> => container != null)
            .map((container) => ({ id: container.id, name: container.name, kind: container.type }))
            .sort((a, b) => a.name.localeCompare(b.name));

          return {
            id: card.id,
            player: card.player,
            team: card.team,
            year: card.year,
            manufacturer: card.manufacturer,
            setName: card.set_name,
            cardNumber: card.card_number,
            category: card.category,
            condition: card.condition,
            gradingCompany: card.grading_company,
            grade: card.grade,
            certNumber: card.cert_number,
            verificationLabel: verificationLabel(card.verification),
            forTrade: card.for_trade,
            purchasePrice: card.purchase_price == null ? null : Number(card.purchase_price),
            estimatedValue: card.estimated_value == null ? null : Number(card.estimated_value),
            valueSourceLabel: valueHistory.length > 0 ? (valueHistory[valueHistory.length - 1]?.sourceLabel ?? null) : null,
            valueNote: card.value_note,
            notes: card.notes,
            frontPhotoUrl: card.front_path ? (urls.get(card.front_path) ?? null) : null,
            backPhotoUrl: card.back_path ? (urls.get(card.back_path) ?? null) : null,
            containers,
            valueHistory,
            createdAt: new Date(card.created_at).toISOString(),
          };
        },
      }),
    ),
  },
});
