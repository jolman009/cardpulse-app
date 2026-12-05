import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";
import { toCardJson } from "../card-json";

export default defineTool({
  name: "list_cards",
  title: "Search Vault cards",
  description: "Search the signed-in user's sports cards by text, sport and grading status. Values are estimates.",
  inputSchema: {
    query: z.string().max(100).optional().describe("Optional player, team, set, manufacturer, year or card-number text."),
    sport: z.enum(["Baseball", "Basketball", "Football", "Hockey", "Soccer", "Other"]).optional().describe("Optional sport filter."),
    graded: z.boolean().optional().describe("True for graded cards, false for raw cards, or omit for both."),
    limit: z.number().int().min(1).max(100).default(50).describe("Maximum number of cards to return, up to 100."),
  },
  annotations: { readOnlyHint: true, openWorldHint: false },
  handler: async ({ query, sport, graded, limit }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    }
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase.from("cards").select("*").order("created_at", { ascending: false }).limit(100);
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };

    const needle = query?.toLocaleLowerCase();
    const cards = (data ?? [])
      .filter((card) => !needle || [card.player, card.team, card.set_name, card.manufacturer, card.year, card.card_number]
        .some((value) => String(value ?? "").toLocaleLowerCase().includes(needle)))
      .filter((card) => !sport || (card.category ?? "Other") === sport)
      .filter((card) => graded === undefined || Boolean(card.grade) === graded)
      .slice(0, limit)
      .map(toCardJson);

    return {
      content: [{ type: "text", text: `Found ${cards.length} card${cards.length === 1 ? "" : "s"}. Values are estimates.` }],
      structuredContent: { cards },
    };
  },
});
