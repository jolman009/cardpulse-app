import { GatewayError, streamResponse } from "./ai-gateway.server";
import { z } from "zod";

export const valuationResult = z.object({
  estimated_value: z.number().finite().nonnegative().nullable(),
  value_note: z.string().min(1),
});

export function valuationRequest(data: Record<string, unknown>) {
  return {
    reasoning: { effort: "low" as const },
    input: [{ role: "user" as const, content: [{
      type: "input_text" as const,
      text: `Estimate a rough current market value in USD for this sports card based on general knowledge. Card: ${JSON.stringify(data)}. Reply ONLY JSON: {"estimated_value":number|null,"value_note":string}. value_note: one short sentence on assumptions.`,
    }] }],
    text: { format: {
      type: "json_schema" as const,
      name: "card_valuation",
      strict: true,
      schema: {
        type: "object",
        properties: { estimated_value: { type: ["number", "null"] }, value_note: { type: "string" } },
        required: ["estimated_value", "value_note"],
        additionalProperties: false,
      },
    } },
  };
}

export async function lighterValuation(data: Record<string, unknown>) {
  try {
    const stream = await streamResponse({ model: "openai/gpt-5.4-mini", ...valuationRequest(data) });
    let text = "";
    let completed = false;
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") text += event.delta;
      if (event.type === "response.completed") completed = true;
      if (event.type === "response.incomplete") {
        throw new Error("AI estimate could not be completed.");
      }
    }
    if (!completed) throw new Error("AI estimate could not be completed.");
    return valuationResult.parse(JSON.parse(text));
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("valuation failed", error.code, error.httpStatus, error.requestId);
      if (error.httpStatus === 429) throw new Error("Too many requests — try again in a moment.");
      if (error.httpStatus === 402) throw new Error("AI credits are used up for this workspace.");
      throw new Error("AI estimate failed — please try again.");
    }
    throw error;
  }
}