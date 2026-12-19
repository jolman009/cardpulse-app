import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type Identified = {
  player: string | null; team: string | null; year: number | null; manufacturer: string | null;
  set_name: string | null; card_number: string | null; condition: string | null;
  grading_company: string | null; grade: string | null; cert_number: string | null; category: string | null;
  estimated_value: number | null; value_note: string | null; confidence: number | null;
  variations?: Variation[] | null;
};
export type Variation = { name: string; look: string; estimated_value: number | null; likelihood: number };

export const identifyCard = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ front: z.string().max(6_000_000), back: z.string().max(6_000_000).nullable(), variations: z.boolean().optional() }).parse(d),
  )
  .handler(async ({ data }) => {
    const { identifyCardPhotos } = await import("./identification.server");
    return (await identifyCardPhotos(data)) as Identified;
  });

export const estimateValue = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.record(z.string(), z.unknown()).parse(d))
  .handler(async ({ data }) => {
    const { lighterValuation } = await import("./valuation.server");
    return lighterValuation(data);
  });
