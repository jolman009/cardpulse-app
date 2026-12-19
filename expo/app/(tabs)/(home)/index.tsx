import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, RefreshControl, ScrollView, View } from "react-native";

import { CardTile, type VaultCard } from "@/components/card-tile";
import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { VaultSummary } from "@/components/vault-summary";
import { type GetVaultSummaryOutput, getVaultSummary, listCards } from "@/lib/api.gen";
import { BackendUnavailableError } from "@/lib/lovable-api";
import { vaultVersion } from "@/lib/scan-draft";
import { space, useThemeColors } from "@/lib/theme";

type Status = "loading" | "ready" | "failed" | "unavailable";
const RECENT = 8;
const TILE = 132;

export default function HomeScreen() {
  const colors = useThemeColors();
  const clearance = useTabBarClearance();
  const [status, setStatus] = useState<Status>("loading");
  const [summary, setSummary] = useState<GetVaultSummaryOutput | null>(null);
  const [recent, setRecent] = useState<VaultCard[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [page, totals] = await Promise.all([listCards(), getVaultSummary()]);
      setRecent(page.cards.slice(0, RECENT));
      setSummary(totals);
      setStatus("ready");
    } catch (error) {
      setStatus(error instanceof BackendUnavailableError ? "unavailable" : "failed");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // A card saved from the Scan tab shows up the next time Home is opened.
  const seen = useRef(vaultVersion());
  useFocusEffect(
    useCallback(() => {
      if (seen.current === vaultVersion()) return;
      seen.current = vaultVersion();
      void load();
    }, [load]),
  );

  async function refresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  return (
    <ScrollView
      className="bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ flexGrow: 1, paddingTop: space.item, paddingBottom: clearance + space.group }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.pulse} />}
    >
      {status === "loading" ? (
        <View className="px-margin" accessibilityLabel="Loading your collection">
          <View className="h-[18px] w-[120px] rounded-control bg-muted" />
          <View className="mt-stack h-[44px] w-[200px] rounded-control bg-muted" />
          <View className="mt-group flex-row gap-item">
            {[0, 1, 2].map((tile) => (
              <View key={tile} className="rounded-control bg-muted" style={{ width: TILE, height: Math.round((TILE * 7) / 5) }} />
            ))}
          </View>
        </View>
      ) : status !== "ready" ? (
        <View className="flex-1 items-center justify-center px-margin">
          <Text className="text-center font-display text-[22px] leading-[28px]">
            {status === "unavailable" ? "Your collection can't load in this preview" : "Your collection didn't load"}
          </Text>
          <Text className="mt-stack text-center text-[15px] leading-[20px] text-muted-foreground">
            {status === "unavailable" ? "Open the app from the main project to see it." : "Check your connection and try again."}
          </Text>
          {status === "failed" ? (
            <Button
              className="mt-group min-w-[160px]"
              onPress={() => {
                setStatus("loading");
                void load();
              }}
            >
              Try again
            </Button>
          ) : null}
        </View>
      ) : summary && summary.cardCount > 0 ? (
        <>
          <View className="px-margin">
            <VaultSummary summary={summary} />
          </View>
          <Text accessibilityRole="header" className="mt-group px-margin font-display text-[20px] leading-[26px] text-foreground">
            Recently added
          </Text>
          <FlatList
            horizontal
            data={recent}
            keyExtractor={(card) => card.id}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: space.margin, paddingTop: space.item, gap: space.item }}
            renderItem={({ item }) => <CardTile card={item} width={TILE} />}
          />
        </>
      ) : (
        <View className="flex-1 items-center justify-center px-margin">
          <Text className="text-center font-display text-[22px] leading-[28px]">No cards saved yet</Text>
          <Text className="mt-stack text-center text-[15px] leading-[20px] text-muted-foreground">
            Cards you add from the Scan tab show up here.
          </Text>
        </View>
      )}
    </ScrollView>
  );
}
