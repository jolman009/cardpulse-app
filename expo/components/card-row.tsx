import { Image } from "expo-image";
import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { money } from "@/lib/money";

import type { VaultCard } from "./card-tile";

const THUMB = 44;

/** One card as a compact list row: small photo, player, set and value. */
export function CardRow({ card, meta }: { card: VaultCard; meta?: string }) {
  const detail = [card.year, card.setName ?? card.manufacturer].filter(Boolean).join(" ");
  const label = [card.player, detail, meta, card.estimatedValue != null ? `estimated ${money(card.estimatedValue)}` : "no value yet"]
    .filter(Boolean)
    .join(", ");
  return (
    <View className="min-h-[62px] flex-row items-center gap-item" accessible accessibilityLabel={label}>
      <View
        className="overflow-hidden rounded-control border-hairline border-foreground/10 bg-muted"
        style={{ width: THUMB, height: Math.round((THUMB * 7) / 5) }}
      >
        {card.photoUrl ? (
          <Image source={{ uri: card.photoUrl }} style={{ width: "100%", height: "100%" }} contentFit="cover" transition={200} />
        ) : null}
      </View>
      <View className="flex-1">
        <Text numberOfLines={1} className="font-medium text-[15px] leading-[20px]">
          {card.player}
        </Text>
        {detail ? (
          <Text numberOfLines={1} variant="caption" className="text-[13px] leading-[18px]">
            {detail}
          </Text>
        ) : null}
        {meta ? (
          <Text numberOfLines={1} className="text-[12px] leading-[16px] text-muted-foreground">
            {meta}
          </Text>
        ) : null}
      </View>
      <Text
        className={card.estimatedValue != null ? "font-display text-[15px] leading-[20px] text-primary" : "text-[13px] leading-[20px] text-muted-foreground"}
        style={{ fontVariant: ["tabular-nums"] }}
      >
        {card.estimatedValue != null ? money(card.estimatedValue) : "No value yet"}
      </Text>
    </View>
  );
}
