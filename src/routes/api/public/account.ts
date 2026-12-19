import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/account")({
  staticData: { sitemap: false },
  server: {
    handlers: apiHandlers(
      apiDelete({
        name: "deleteAccount",
        summary:
          "Permanently deletes the signed-in collector's account, cards, photos, value history, binders and share links.",
        output: z.object({ deleted: z.boolean() }),
        handler: async ({ userId }) => {
          // The helper has verified the caller's token; the privileged client only ever touches that user's data.
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { deleteAccount } = await import("@/lib/account-deletion.server");
          await deleteAccount(supabaseAdmin, userId);
          return { deleted: true };
        },
      }),
    ),
  },
});
