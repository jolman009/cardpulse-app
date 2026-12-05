import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";
import { toCardJson } from "../card-json";

export default defineTool({
  name: "get_card",
  title: "Get card details",
  description: "Get one card from the signed-in user's Vault by its card ID. Values are estimates.",
  inputSchema: {
    id: z.string().uuid().describe("The card ID returned by list_cards."),
  },
  annotations: { readOnlyHint: true, openWorldHint: false },
  handler: async ({ id }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    }
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase.from("cards").select("*").eq("id", id).maybeSingle();
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    if (!data) return { content: [{ type: "text", text: "Card not found in your Vault." }], isError: true };

    return {
      content: [{ type: "text", text: `Found ${data.player}. The value is an estimate.` }],
      structuredContent: { card: toCardJson(data) },
    };
  },
});
