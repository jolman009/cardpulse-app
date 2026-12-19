import { Image } from "expo-image";
import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import type { ListCardsOutput } from "@/lib/api.gen";
import { money } from "@/lib/money";

export type VaultCard = ListCardsOutput["cards"][number];

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function CardTile({ card, width, meta }: { card: VaultCard; width: number; meta?: string }) {
  const detail = [card.year, card.setName ?? card.manufacturer].filter(Boolean).join(" ");
  const label = [card.player, detail, meta, card.estimatedValue != null ? `estimated ${money(card.estimatedValue)}` : "no value yet"]
    .filter(Boolean)
    .join(", ");
  return (
    <View style={{ width }} accessible accessibilityLabel={label}>
      <View
        className="items-center justify-center overflow-hidden rounded-control border-hairline border-foreground/10 bg-muted"
        style={{ width, height: Math.round((width * 7) / 5) }}
      >
        {card.photoUrl ? (
          <Image source={{ uri: card.photoUrl }} style={{ width: "100%", height: "100%" }} contentFit="cover" transition={200} />
        ) : (
          <Text className="font-display text-[28px] leading-[34px] text-muted-foreground">{initials(card.player)}</Text>
        )}
      </View>
      <Text numberOfLines={1} className="mt-stack font-medium text-[15px] leading-[20px]">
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
      <Text
        className={card.estimatedValue != null ? "mt-inline font-display text-[15px] leading-[20px] text-primary" : "mt-inline text-[13px] leading-[20px] text-muted-foreground"}
        style={{ fontVariant: ["tabular-nums"] }}
      >
        {card.estimatedValue != null ? money(card.estimatedValue) : "No value yet"}
      </Text>
    </View>
  );
}
