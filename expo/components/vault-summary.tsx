import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import type { GetVaultSummaryOutput } from "@/lib/api.gen";
import { money } from "@/lib/money";

/** The collection's estimated value and card count. */
export function VaultSummary({ summary }: { summary: GetVaultSummaryOutput }) {
  return (
    <View className="pb-stack pt-item">
      <Text className="font-medium text-[13px] leading-[18px] text-pulse">Estimated value</Text>
      <Text
        adjustsFontSizeToFit
        numberOfLines={1}
        className="font-display text-[44px] leading-[52px] tracking-tight text-foreground"
        style={{ fontVariant: ["tabular-nums"] }}
      >
        {money(summary.estimatedTotal)}
      </Text>
      <Text className="mt-inline text-[15px] leading-[20px] text-muted-foreground">
        {summary.cardCount === 1 ? "1 card" : `${summary.cardCount} cards`}
        {summary.valuedCount < summary.cardCount ? `, ${summary.cardCount - summary.valuedCount} without a value yet` : ""}
      </Text>
      <Text className="mt-inline text-[13px] leading-[18px] text-muted-foreground">Values are estimates, not appraisals.</Text>
    </View>
  );
}
