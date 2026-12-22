import { GatewayError, streamResponse } from "./ai-gateway.server";

export type IdentificationContent =
  | { type: "input_text"; text: string }
  | { type: "input_image"; image_url: string; detail: "auto" };

export async function identifyPhoto(content: IdentificationContent[]): Promise<string> {
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      // No breakpoints: scan photos are unique and their cache writes were not reused.
      prompt_cache_options: { mode: "explicit" },
      reasoning: { effort: "low" },
      input: [{ role: "user", content }],
    });
    let text = "";
    let completed = false;
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") text += event.delta;
      if (event.type === "response.completed") completed = true;
      if (event.type === "response.incomplete") throw new Error("AI request failed");
    }
    if (!completed) throw new Error("AI request failed");
    return text;
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("identification failed", error.code, error.httpStatus, error.requestId);
      if (error.httpStatus === 429) throw new Error("Too many requests — try again in a moment.");
      if (error.httpStatus === 402) throw new Error("AI credits are used up for this workspace.");
      throw new Error("AI request failed");
    }
    throw error;
  }
}

const FIELDS = `{"player":string,"team":string|null,"year":number|null,"manufacturer":string|null,"set_name":string|null,"card_number":string|null,"condition":string|null,"grading_company":string|null,"grade":string|null,"cert_number":string|null,"category":"Baseball"|"Basketball"|"Football"|"Hockey"|"Soccer"|"Other"|null,"estimated_value":number|null,"value_note":string,"confidence":number`;
const VARIATION_FIELDS = `,"variations":[{"name":string,"look":string,"estimated_value":number|null,"likelihood":number}]`;
const VARIATION_RULES = ` variations: for modern sets with parallels (e.g. Topps Chrome, Panini Prizm), list the 3-4 most probable parallels/variations this exact card could be (always include "Base" if plausible), most likely first. name: short parallel name (e.g. "Base", "Refractor", "Silver Prizm", "Pink Prizm", "SP Image Variation"). look: one short visual cue to tell it apart (border color, shimmer pattern, serial numbering). estimated_value: value for that parallel. likelihood 0-1. Use [] if the set has no parallels.`;

function parseJson(text: string) {
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new Error("Could not read the AI response");
  return JSON.parse(m[0]);
}

/** Shared by the website's scan and the phone app's scan, so both send the same instruction and photos. */
export async function identifyCardPhotos(data: { front: string; back?: string | null | undefined; variations?: boolean | undefined }): Promise<unknown> {
  // Batch and phone scans never show parallels, so they pass variations: false and skip paying for that output.
  const wantVariations = data.variations !== false;
  const content: IdentificationContent[] = [
    {
      type: "input_text",
      text: `You are an expert sports card identifier (baseball, basketball, football, hockey, soccer, other). Read all printed text on these card photos (front${data.back ? " and back" : ""}). Identify the card and its sport (category). If it is in a grading slab, read the grading company, grade and certificate number from the label. Estimate a rough current market value in USD for this exact card and condition based on your general knowledge (clearly an estimate). Reply with ONLY JSON matching: ${FIELDS}${wantVariations ? VARIATION_FIELDS : ""}}. value_note: one short sentence on what the estimate assumes. confidence: 0-1. Use null when unknown; never invent.${wantVariations ? VARIATION_RULES : ""} set_name must NOT include the parallel name.`,
    },
    { type: "input_image", image_url: data.front, detail: "auto" },
  ];
  if (data.back) content.push({ type: "input_image", image_url: data.back, detail: "auto" });
  return parseJson(await identifyPhoto(content));
}
