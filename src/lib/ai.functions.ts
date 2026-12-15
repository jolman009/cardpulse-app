import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const GATEWAY = "https://ai.gateway.lovable.dev/v1/responses";
const MODEL = "openai/gpt-6-astra";

const FIELDS = `{"player":string,"team":string|null,"year":number|null,"manufacturer":string|null,"set_name":string|null,"card_number":string|null,"condition":string|null,"grading_company":string|null,"grade":string|null,"cert_number":string|null,"category":"Baseball"|"Basketball"|"Football"|"Hockey"|"Soccer"|"Other"|null,"estimated_value":number|null,"value_note":string,"confidence":number`;
const VARIATION_FIELDS = `,"variations":[{"name":string,"look":string,"estimated_value":number|null,"likelihood":number}]`;
const VARIATION_RULES = ` variations: for modern sets with parallels (e.g. Topps Chrome, Panini Prizm), list the 3-4 most probable parallels/variations this exact card could be (always include "Base" if plausible), most likely first. name: short parallel name (e.g. "Base", "Refractor", "Silver Prizm", "Pink Prizm", "SP Image Variation"). look: one short visual cue to tell it apart (border color, shimmer pattern, serial numbering). estimated_value: value for that parallel. likelihood 0-1. Use [] if the set has no parallels.`;

async function callGateway(content: unknown[]): Promise<string> {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) throw new Error("AI is not configured");
  const res = await fetch(GATEWAY, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
      "X-Lovable-AIG-SDK": "fetch",
    },
    body: JSON.stringify({
      model: MODEL,
      stream: true,
      store: false,
      reasoning: { effort: "low" },
      input: [{ role: "user", content }],
    }),
  });
  if (!res.ok || !res.body) {
    if (res.status === 429) throw new Error("Too many requests — try again in a moment.");
    if (res.status === 402) throw new Error("AI credits are used up for this workspace.");
    throw new Error(`AI request failed (${res.status})`);
  }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let idx;
    while ((idx = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, idx).trim();
      buf = buf.slice(idx + 1);
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (!data || data === "[DONE]") continue;
      try {
        const ev = JSON.parse(data);
        if (ev.type === "response.output_text.delta") text += ev.delta ?? "";
        if (ev.type === "error" || ev.type === "response.failed") throw new Error("AI request failed");
      } catch (e) {
        if (e instanceof Error && e.message === "AI request failed") throw e;
      }
    }
  }
  return text;
}

export type Identified = {
  player: string | null; team: string | null; year: number | null; manufacturer: string | null;
  set_name: string | null; card_number: string | null; condition: string | null;
  grading_company: string | null; grade: string | null; cert_number: string | null; category: string | null;
  estimated_value: number | null; value_note: string | null; confidence: number | null;
  variations?: Variation[] | null;
};
export type Variation = { name: string; look: string; estimated_value: number | null; likelihood: number };

function parseJson(text: string) {
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new Error("Could not read the AI response");
  return JSON.parse(m[0]);
}

export const identifyCard = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ front: z.string().max(6_000_000), back: z.string().max(6_000_000).nullable(), variations: z.boolean().optional() }).parse(d),
  )
  .handler(async ({ data }) => {
    // Batch scans never show parallels, so they pass variations: false and skip paying for that output.
    const wantVariations = data.variations !== false;
    const content: unknown[] = [
      {
        type: "input_text",
        text: `You are an expert sports card identifier (baseball, basketball, football, hockey, soccer, other). Read all printed text on these card photos (front${data.back ? " and back" : ""}). Identify the card and its sport (category). If it is in a grading slab, read the grading company, grade and certificate number from the label. Estimate a rough current market value in USD for this exact card and condition based on your general knowledge (clearly an estimate). Reply with ONLY JSON matching: ${FIELDS}${wantVariations ? VARIATION_FIELDS : ""}}. value_note: one short sentence on what the estimate assumes. confidence: 0-1. Use null when unknown; never invent.${wantVariations ? VARIATION_RULES : ""} set_name must NOT include the parallel name.`,
      },
      { type: "input_image", image_url: data.front },
    ];
    if (data.back) content.push({ type: "input_image", image_url: data.back });
    return parseJson(await callGateway(content)) as Identified;
  });

export const estimateValue = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.record(z.string(), z.unknown()).parse(d))
  .handler(async ({ data }) => {
    const { lighterValuation } = await import("./valuation.server");
    return lighterValuation(data);
  });
