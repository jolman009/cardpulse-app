import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { SCAN_SPORTS, scanVerification } from "@/lib/api-schemas/scan";
import { cardSearchFilter } from "@/lib/card-search";
import { FILED_SPORTS, findSportContainer } from "@/lib/sport-container";
import { verificationLabel } from "@/lib/value-series";

const PAGE_SIZE = 50;
const COLUMNS =
  "id, player, team, year, manufacturer, set_name, card_number, category, grading_company, grade, estimated_value, value_note, for_trade, verification, front_path, created_at" as const;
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
  verificationLabel: z.string(),
  photoUrl: z.string().nullable(),
  createdAt: z.iso.datetime({ offset: true }),
});

const optionalText = (max: number) => z.string().trim().max(max).nullable().optional();
// Saved Vault photos are JPEGs the phone already sized; the limit keeps one request small.
const SavedPhoto = z.string().max(6_000_000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/);

function photoBytes(dataUrl: string): Uint8Array {
  const binary = atob(dataUrl.slice(dataUrl.indexOf(",") + 1));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export const Route = createFileRoute("/api/public/cards")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listCards",
        input: z.object({
          offset: z.number().int().min(0).optional(),
          // Short lists such as Home's top holdings ask for fewer than a full page.
          limit: z.number().int().min(1).max(PAGE_SIZE).optional(),
          q: z.string().max(100).optional(),
          status: z.enum(["all", "forTrade", "graded", "raw"]).optional(),
          sport: z.string().max(40).optional(),
          containerId: z.uuid().optional(),
          sort: z.enum(["recent", "value", "year", "player"]).optional(),
        }),
        output: z.object({ cards: z.array(Card), total: z.number(), nextOffset: z.number().nullable() }),
        handler: async ({ input, supabase }) => {
          const offset = input.offset ?? 0;
          const size = input.limit ?? PAGE_SIZE;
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
          const { data, error, count } = await sorted.order("id", { ascending: false }).range(offset, offset + size - 1);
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
              verificationLabel: verificationLabel(row.verification),
              photoUrl: row.front_path ? (urls.get(row.front_path) ?? null) : null,
              createdAt: new Date(row.created_at).toISOString(),
            })),
            total,
            nextOffset: data.length === size && next < total ? next : null,
          };
        },
      }),
      apiPost({
        name: "createCard",
        input: z.object({
          player: z.string().trim().min(1).max(200),
          team: optionalText(200),
          year: z.number().int().min(1800).max(2100).nullable().optional(),
          manufacturer: optionalText(200),
          setName: optionalText(200),
          cardNumber: optionalText(60),
          condition: optionalText(200),
          gradingCompany: optionalText(60),
          grade: optionalText(60),
          certNumber: optionalText(60),
          category: z.enum(SCAN_SPORTS).nullable().optional(),
          purchasePrice: z.number().min(0).max(100_000_000).nullable().optional(),
          estimatedValue: z.number().min(0).max(100_000_000).nullable().optional(),
          // "user" when the collector typed the value; otherwise it is the AI's estimate.
          valueSource: z.enum(["ai_estimate", "user"]).optional(),
          valueNote: optionalText(500),
          frontPhoto: SavedPhoto.nullable().optional(),
          backPhoto: SavedPhoto.nullable().optional(),
        }),
        output: z.object({
          id: z.uuid(),
          // The sport binder or box the card was filed into, when exactly one fits.
          containerName: z.string().nullable(),
          // Set when the card is saved but could not be filed; the save itself never fails for this.
          filingNote: z.string().nullable(),
        }),
        handler: async ({ input, supabase, userId }) => {
          const blank = (value: string | null | undefined) => value || null;
          const uploaded: string[] = [];
          const upload = async (photo: string | null | undefined, side: "front" | "back") => {
            if (!photo) return null;
            const path = `${userId}/${crypto.randomUUID()}-${side}.jpg`;
            const { error } = await supabase.storage.from("card-photos").upload(path, photoBytes(photo), { contentType: "image/jpeg" });
            if (error) throw apiError(400, "The photo could not be saved.");
            uploaded.push(path);
            return path;
          };
          const source = input.valueSource ?? "ai_estimate";

          let card: { id: string; category: string | null; estimated_value: number | null };
          try {
            const front_path = await upload(input.frontPhoto, "front");
            const back_path = await upload(input.backPhoto, "back");
            const { data, error } = await supabase
              .from("cards")
              .insert({
                player: input.player,
                team: blank(input.team),
                year: input.year ?? null,
                manufacturer: blank(input.manufacturer),
                set_name: blank(input.setName),
                card_number: blank(input.cardNumber),
                condition: blank(input.condition),
                grading_company: blank(input.gradingCompany),
                grade: blank(input.grade),
                cert_number: blank(input.certNumber),
                category: input.category ?? null,
                purchase_price: input.purchasePrice ?? null,
                estimated_value: input.estimatedValue ?? null,
                // The note explains what the AI assumed, so it is dropped when the collector typed the value.
                value_note: source === "ai_estimate" && input.estimatedValue != null ? blank(input.valueNote) : null,
                verification: scanVerification(input.gradingCompany, input.grade),
                front_path,
                back_path,
              })
              .select("id, category, estimated_value")
              .single();
            if (error) throw error;
            card = data;
          } catch (error) {
            // No card row was written, so its photos would be orphans.
            if (uploaded.length > 0) await supabase.storage.from("card-photos").remove(uploaded);
            throw error;
          }

          // From here the card is saved: a failure below must not look like a failed save and invite a duplicate.
          let filingNote: string | null = null;
          if (card.estimated_value != null) {
            const { error } = await supabase.from("valuations").insert({ card_id: card.id, value: card.estimated_value, source });
            if (error) filingNote = "Saved, but its value history could not be started.";
          }

          let containerName: string | null = null;
          const sport = card.category?.trim() ?? "";
          if (FILED_SPORTS.includes(sport.toLowerCase())) {
            const containers = await supabase.from("containers").select("id, name, type");
            const match = containers.error ? null : findSportContainer(card.category, containers.data);
            if (match) {
              const link = await supabase
                .from("card_containers")
                .upsert({ card_id: card.id, container_id: match.id }, { onConflict: "card_id,container_id", ignoreDuplicates: true });
              if (link.error) filingNote = `Saved, but it could not be filed in ${match.name}.`;
              else containerName = match.name;
            } else {
              filingNote = containers.error
                ? "Saved, but it could not be filed in a binder."
                : `Saved. No single ${sport} binder or box was found to file it in.`;
            }
          }
          return { id: card.id, containerName, filingNote };
        },
      }),
    ),
  },
});
