import { defineTool } from "@lovable.dev/mcp-js";
import { supabaseForUser } from "../supabase";

const money = (value: number) => Math.round(value * 100) / 100;

export default defineTool({
  name: "collection_summary",
  title: "Summarize collection",
  description: "Summarize the signed-in user's Vault size, estimated value, purchase cost and sports breakdown.",
  inputSchema: {},
  annotations: { readOnlyHint: true, openWorldHint: false },
  handler: async (_args, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    }
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase
      .from("cards")
      .select("category,estimated_value,purchase_price,grade")
      .limit(5000);
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };

    const cards = data ?? [];
    const sportCounts = new Map<string, number>();
    for (const card of cards) {
      const sport = card.category ?? "Other";
      sportCounts.set(sport, (sportCounts.get(sport) ?? 0) + 1);
    }
    const summary = {
      card_count: cards.length,
      valued_card_count: cards.filter((card) => card.estimated_value != null).length,
      graded_card_count: cards.filter((card) => Boolean(card.grade)).length,
      estimated_value_usd: money(cards.reduce((sum, card) => sum + Number(card.estimated_value ?? 0), 0)),
      purchase_cost_usd: money(cards.reduce((sum, card) => sum + Number(card.purchase_price ?? 0), 0)),
      sports: [...sportCounts.entries()].map(([sport, count]) => ({ sport, count })),
      value_basis: "AI and user-entered estimates, not guaranteed market prices",
    };

    return {
      content: [{ type: "text", text: `${summary.card_count} cards; estimated value $${summary.estimated_value_usd}. Values are estimates.` }],
      structuredContent: { summary },
    };
  },
});
