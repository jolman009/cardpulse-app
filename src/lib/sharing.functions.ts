import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import type { SharedCollection } from "@/lib/sharing";

const sharedCardSchema = z.object({
  id: z.string().uuid(),
  player: z.string(),
  team: z.string().nullable(),
  year: z.number().int().nullable(),
  manufacturer: z.string().nullable(),
  set_name: z.string().nullable(),
  card_number: z.string().nullable(),
  condition: z.string().nullable(),
  grading_company: z.string().nullable(),
  grade: z.string().nullable(),
  category: z.string().nullable(),
  estimated_value: z.number().nullable(),
  verification: z.enum(["unverified", "user_reported", "graded", "authenticated"]),
  front_path: z.string().nullable(),
});

const sharedCollectionSchema = z.object({
  name: z.string(),
  type: z.enum(["binder", "box", "slab_case", "collection"]),
  card_count: z.number().int().nonnegative(),
  cards: z.array(sharedCardSchema).max(200),
});

export const getSharedCollection = createServerFn({ method: "GET" })
  .inputValidator((data: { token: string }) => z.object({ token: z.string().uuid() }).parse(data))
  .handler(async ({ data }): Promise<SharedCollection | null> => {
    setResponseHeader("Cache-Control", "private, no-store");
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
    const publicClient = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const headers = new Headers(init?.headers);
          if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`)
            headers.delete("Authorization");
          headers.set("apikey", key);
          return fetch(input, { ...init, headers });
        },
      },
    });
    const { data: payload, error } = await publicClient.rpc("get_shared_collection", {
      share_token: data.token,
    });
    if (error) throw new Error("This collection could not be loaded.");
    if (!payload) return null;
    const collection = sharedCollectionSchema.parse(payload);
    const paths = [
      ...new Set(collection.cards.flatMap((card) => (card.front_path ? [card.front_path] : []))),
    ];
    const photoUrls = new Map<string, string>();

    // Signing private photos is permitted only after the share token has resolved this exact collection.
    if (paths.length) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: signed, error: signError } = await supabaseAdmin.storage
        .from("card-photos")
        .createSignedUrls(paths, 3600);
      if (signError) throw new Error("Collection photos could not be loaded.");
      signed.forEach((photo) => {
        if (photo.path && photo.signedUrl) photoUrls.set(photo.path, photo.signedUrl);
      });
    }

    return {
      name: collection.name,
      type: collection.type,
      card_count: collection.card_count,
      cards: collection.cards.map(({ front_path, ...card }) => ({
        ...card,
        front_url: front_path ? (photoUrls.get(front_path) ?? null) : null,
      })),
    };
  });
