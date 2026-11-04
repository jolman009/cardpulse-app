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

async function getToken(id: string, secret: string) {
  const res = await fetch("https://api.ebay.com/identity/v1/oauth2/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${btoa(`${id}:${secret}`)}`,
    },
    body: "grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope",
  });
  if (!res.ok) {
    console.error("eBay token failed", res.status, await res.text());
    throw new Error(`eBay sign-in failed (${res.status}). Check your eBay keys.`);
  }
  return ((await res.json()) as { access_token: string }).access_token;
}

export const ebayAskingPrice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => Input.parse(d))
  .handler(async ({ data }) => {
    const id = process.env["EBAY_CLIENT_ID"];
    const secret = process.env["EBAY_CLIENT_SECRET"];
    if (!id || !secret) throw new Error("eBay isn't connected yet — add your eBay keys first.");
    const token = await getToken(id, secret);
    const q = [data.year, data.manufacturer, data.set_name, data.player, data.card_number ? `#${data.card_number}` : null, data.grading_company, data.grade]
      .filter(Boolean)
      .join(" ");
    const url = new URL("https://api.ebay.com/buy/browse/v1/item_summary/search");
    url.searchParams.set("q", q);
    url.searchParams.set("category_ids", "261328"); // Sports Trading Card Singles
    url.searchParams.set("filter", "buyingOptions:{FIXED_PRICE},priceCurrency:USD");
    url.searchParams.set("limit", "50");
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}`, "X-EBAY-C-MARKETPLACE-ID": "EBAY_US" },
    });
    if (!res.ok) {
      const body = await res.text();
      console.error("eBay search failed", res.status, body);
      throw new Error(`eBay search failed (${res.status})`);
    }
    type Item = {
      title?: string; itemWebUrl?: string; condition?: string;
      price?: { value: string };
      image?: { imageUrl?: string }; thumbnailImages?: { imageUrl?: string }[];
    };
    const json = (await res.json()) as { itemSummaries?: Item[] };
    const items = json.itemSummaries ?? [];
    const searchUrl = `https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(q)}&_sacat=261328`;
    const comps = items
      .map((i) => ({
        title: i.title ?? "eBay listing",
        price: Number(i.price?.value),
        url: i.itemWebUrl && i.itemWebUrl.startsWith("https://") ? i.itemWebUrl : null,
        image: i.thumbnailImages?.[0]?.imageUrl ?? i.image?.imageUrl ?? null,
        condition: i.condition ?? null,
      }))
      .filter((c) => Number.isFinite(c.price) && c.price > 0)
      .slice(0, 8);
    const prices = items
      .map((i) => Number(i.price?.value))
      .filter((n) => Number.isFinite(n) && n > 0)
      .sort((a, b) => a - b);
    if (!prices.length) return { median: null, low: null, high: null, count: 0, query: q, comps, searchUrl };
    // trim outliers (top/bottom 10%) before taking range
    const cut = Math.floor(prices.length * 0.1);
    const core = prices.length >= 10 ? prices.slice(cut, prices.length - cut) : prices;
    const median = core[Math.floor(core.length / 2)]!;
    return { median, low: core[0]!, high: core[core.length - 1]!, count: prices.length, query: q, comps, searchUrl };
  });
