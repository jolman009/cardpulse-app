import { queryOptions, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type Card = Database["public"]["Tables"]["cards"]["Row"];
export type CardInsert = Database["public"]["Tables"]["cards"]["Insert"];
export type Verification = Database["public"]["Enums"]["verification_status"];

export const VERIFICATION_LABEL: Record<Verification, string> = {
  unverified: "Unverified",
  user_reported: "User reported",
  graded: "Graded",
  authenticated: "Authenticated",
};

export const cardsQuery = queryOptions({
  queryKey: ["cards"],
  queryFn: async () => {
    const { data, error } = await supabase.from("cards").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});

export const cardQuery = (id: string) =>
  queryOptions({
    queryKey: ["cards", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("cards").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

export const valuationsQuery = (cardId: string) =>
  queryOptions({
    queryKey: ["valuations", cardId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("valuations")
        .select("*")
        .eq("card_id", cardId)
        .order("recorded_at", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

export const allValuationsQuery = queryOptions({
  queryKey: ["valuations"],
  queryFn: async () => {
    const { data, error } = await supabase.from("valuations").select("card_id,value,recorded_at").order("recorded_at");
    if (error) throw error;
    return data;
  },
});

export function useSignedUrl(path: string | null | undefined) {
  return useQuery({
    queryKey: ["signed", path],
    enabled: !!path,
    staleTime: 50 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("card-photos").createSignedUrl(path!, 3600);
      if (error) throw error;
      return data.signedUrl;
    },
  });
}

export async function uploadPhoto(userId: string, dataUrl: string, side: "front" | "back") {
  const blob = await (await fetch(dataUrl)).blob();
  const path = `${userId}/${crypto.randomUUID()}-${side}.jpg`;
  const { error } = await supabase.storage.from("card-photos").upload(path, blob, { contentType: "image/jpeg" });
  if (error) throw error;
  return path;
}

export async function fileToDataUrl(file: File, max = 1280): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * scale);
    c.height = Math.round(img.height * scale);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export const usd = (n: number | null | undefined, compact = false) =>
  n == null
    ? "—"
    : new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: compact ? 1 : 0,
        notation: compact && n >= 10000 ? "compact" : "standard",
      }).format(n);

export const cardTitle = (c: Pick<Card, "year" | "manufacturer" | "set_name">) =>
  [c.year, c.set_name || c.manufacturer].filter(Boolean).join(" ") || "Unknown set";

export const SPORTS = ["Baseball", "Basketball", "Football", "Hockey", "Soccer", "Other"] as const;
