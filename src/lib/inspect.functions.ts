import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Inspection } from "./grading";

const SHAPE = `{"centering":{"front_lr":"55/45","front_tb":"50/50","back_lr":string|null,"back_tb":string|null},"subgrades":{"centering":number,"corners":number,"edges":number,"surface":number},"flaws":[string],"grade_low":number,"grade_high":number,"summary":string,"confidence":number,"graded_value":number|null,"raw_value":number|null}`;

export const inspectCard = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ front: z.string().url(), back: z.string().url().nullable(), card: z.string().max(500) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    // Only the caller's own card photos (signed URLs from our storage) may be sent to the AI.
    const base = process.env["SUPABASE_URL"];
    const ownPhoto = (u: string) => {
      if (!base) return false;
      try {
        const url = new URL(u);
        const origin = new URL(base).origin;
        return url.origin === origin && url.pathname.startsWith(`/storage/v1/object/sign/card-photos/${context.userId}/`) && !url.pathname.includes("..");
      } catch {
        return false;
      }
    };
    if (!ownPhoto(data.front) || (data.back && !ownPhoto(data.back))) throw new Error("Only your saved card photos can be inspected.");
    const { streamMessage, GatewayError } = await import("./ai-gateway.server");
    const { inspectionPhoto } = await import("./inspection-photo.server");
    const [front, back] = await Promise.all([inspectionPhoto(data.front), data.back ? inspectionPhoto(data.back) : null]);
    const content = [
      front,
      ...(back ? [back] : []),
      {
        type: "text" as const,
        text: `You are a professional PSA card grader. Card: ${data.card}. Photo 1 is the front${data.back ? ", photo 2 the back" : ""}. Inspect condition strictly by PSA standards (PSA 10 needs ~55/45 front and 75/25 back centering). Measure centering ratios from border widths, rate subgrades 1-10 (half points allowed), list concrete flaws (corner whitening, edge chipping, print lines, scratches, dimples, off-centering) with location. Predict the PSA grade range. Estimate rough USD raw_value and graded_value at the most likely grade (general knowledge, estimate). confidence 0-1 reflecting photo quality. Reply with ONLY JSON: ${SHAPE}`,
      },
    ];
    try {
      const stream = await streamMessage({
        model: "anthropic/claude-sonnet-5.5",
        max_tokens: 2000,
        messages: [{ role: "user", content }],
      });
      let text = "";
      for await (const ev of stream) {
        const e = ev as { type?: string; delta?: { type?: string; text?: string } };
        if (e.type === "content_block_delta" && e.delta?.type === "text_delta") text += e.delta.text ?? "";
      }
      const m = text.match(/\{[\s\S]*\}/);
      if (!m) throw new Error("Claude didn't return an inspection. Try clearer photos.");
      return JSON.parse(m[0]) as Inspection;
    } catch (e) {
      if (e instanceof GatewayError) {
        console.error("inspect failed", e.code, e.httpStatus, e.requestId);
        if (e.httpStatus === 429) throw new Error("Too many requests — try again in a moment.");
        if (e.httpStatus === 402) throw new Error("AI credits are used up for this workspace.");
        throw new Error("Inspection failed — please try again.");
      }
      throw e;
    }
  });
