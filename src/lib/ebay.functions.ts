import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const Input = z.object({
  player: z.string().max(200),
  year: z.number().int().nullable(),
  manufacturer: z.string().max(200).nullable(),
  set_name: z.string().max(200).nullable(),
  card_number: z.string().max(50).nullable(),
  grading_company: z.string().max(50).nullable(),
  grade: z.string().max(20).nullable(),
});

export const ebayAskingPrice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => Input.parse(d))
  .handler(async ({ data }) => {
    const { ebayAsking } = await import("./ebay.server");
    return ebayAsking(data);
  });
