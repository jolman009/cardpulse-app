import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";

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
      console.error("identification failed", error.code, error.httpStatus, error.ids);
      if (error.httpStatus === 429) throw new Error("Too many requests — try again in a moment.");
      if (error.httpStatus === 402) throw new Error("AI credits are used up for this workspace.");
      throw new Error("AI request failed");
    }
    throw error;
  }
}