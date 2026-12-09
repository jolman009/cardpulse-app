import { queryOptions } from "@tanstack/react-query";
import { BookOpen, Package, Shield, Star, type LucideIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type Container = Database["public"]["Tables"]["containers"]["Row"];
export type ContainerType = Database["public"]["Enums"]["container_type"];
export type CollectionShare = Database["public"]["Tables"]["collection_shares"]["Row"];

export const CONTAINER_TYPES: { type: ContainerType; label: string; icon: LucideIcon }[] = [
  { type: "binder", label: "Binder", icon: BookOpen },
  { type: "box", label: "Box", icon: Package },
  { type: "slab_case", label: "Slab case", icon: Shield },
  { type: "collection", label: "Collection", icon: Star },
];
export const containerIcon = (t: ContainerType) => CONTAINER_TYPES.find((c) => c.type === t)!.icon;

export const containersQuery = queryOptions({
  queryKey: ["containers"],
  queryFn: async () => {
    const { data, error } = await supabase.from("containers").select("*").order("name");
    if (error) throw error;
    return data;
  },
});

export const cardContainersQuery = queryOptions({
  queryKey: ["card_containers"],
  queryFn: async () => {
    const { data, error } = await supabase.from("card_containers").select("card_id,container_id");
    if (error) throw error;
    return data;
  },
});

export const collectionSharesQuery = queryOptions({
  queryKey: ["collection_shares"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("collection_shares")
      .select("*")
      .order("created_at");
    if (error) throw error;
    return data;
  },
});

/** Adds cards to a container; cards already inside are left untouched (a card can live in many containers). */
export async function addCardsToContainer(containerId: string, cardIds: string[]) {
  if (!cardIds.length) return;
  const { error } = await supabase.from("card_containers").upsert(
    cardIds.map((card_id) => ({ card_id, container_id: containerId })),
    { onConflict: "card_id,container_id", ignoreDuplicates: true },
  );
  if (error) throw error;
}

export async function removeCardsFromContainer(containerId: string, cardIds: string[]) {
  const { error } = await supabase
    .from("card_containers")
    .delete()
    .eq("container_id", containerId)
    .in("card_id", cardIds);
  if (error) throw error;
}
