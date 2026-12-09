import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";

const sharedPhotoSchema = z.object({
  cards: z.array(z.object({ id: z.string().uuid(), front_path: z.string().nullable() })),
});

export const Route = createFileRoute("/api/public/shared-photo/$token/$cardId")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ params }) => {
        const parsedParams = z
          .object({ token: z.string().uuid(), cardId: z.string().uuid() })
          .safeParse(params);
        if (!parsedParams.success) return new Response("Not found", { status: 404 });
        const { token, cardId } = parsedParams.data;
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
          share_token: token,
        });
        if (error || !payload) return new Response("Not found", { status: 404 });
        const parsed = sharedPhotoSchema.safeParse(payload);
        const frontPath = parsed.success
          ? parsed.data.cards.find((card) => card.id === cardId)?.front_path
          : null;
        if (!frontPath) return new Response("Not found", { status: 404 });

        // The share RPC authorized this exact card; only then may privileged storage read its private photo.
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: photo, error: photoError } = await supabaseAdmin.storage
          .from("card-photos")
          .download(frontPath);
        if (photoError) return new Response("Not found", { status: 404 });
        return new Response(photo, {
          headers: {
            "Content-Type": photo.type || "image/jpeg",
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
          },
        });
      },
    },
  },
});
