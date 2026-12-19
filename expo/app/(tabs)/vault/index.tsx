import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, RefreshControl, View } from "react-native";

import { CardTile, type VaultCard } from "@/components/card-tile";
import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { VaultSummary } from "@/components/vault-summary";
import { type GetVaultSummaryOutput, getVaultSummary, listCards } from "@/lib/api.gen";
import { useColumns } from "@/lib/layout";
import { BackendUnavailableError } from "@/lib/lovable-api";
import { space, useThemeColors } from "@/lib/theme";

type Status = "loading" | "ready" | "failed" | "unavailable";

export default function VaultScreen() {
  const clearance = useTabBarClearance();
  const colors = useThemeColors();
  const { columns, width } = useColumns(150);
  const [status, setStatus] = useState<Status>("loading");
  const [cards, setCards] = useState<VaultCard[]>([]);
  const [summary, setSummary] = useState<GetVaultSummaryOutput | null>(null);
  const [nextOffset, setNextOffset] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreFailed, setMoreFailed] = useState(false);
  const busyMore = useRef(false);

  const load = useCallback(async () => {
    try {
      const [page, totals] = await Promise.all([listCards(), getVaultSummary()]);
      setCards(page.cards);
      setNextOffset(page.nextOffset);
      setSummary(totals);
      setMoreFailed(false);
      setStatus("ready");
    } catch (error) {
      setStatus(error instanceof BackendUnavailableError ? "unavailable" : "failed");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function refresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  async function loadMore() {
    if (nextOffset == null || busyMore.current) return;
    busyMore.current = true;
    setLoadingMore(true);
    setMoreFailed(false);
    try {
      const page = await listCards({ offset: nextOffset });
      setCards((current) => {
        const seen = new Set(current.map((card) => card.id));
        return [...current, ...page.cards.filter((card) => !seen.has(card.id))];
      });
      setNextOffset(page.nextOffset);
    } catch {
      setMoreFailed(true);
    } finally {
      busyMore.current = false;
      setLoadingMore(false);
    }
  }

  if (status === "loading") {
    return <Skeleton />;
  }

  if (status !== "ready") {
    return (
      <View className="flex-1 items-center justify-center bg-background px-margin">
        <Text className="text-center font-display text-[22px] leading-[28px]">
          {status === "unavailable"
            ? "Your cards can't load in this preview"
            : "Your cards didn't load"}
        </Text>
        <Text className="mt-stack text-center text-[15px] leading-[20px] text-muted-foreground">
          {status === "unavailable"
            ? "Open the app from the main project to see your Vault."
            : "Check your connection and try again."}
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
    );
  }

  return (
    <FlatList
      key={columns}
      data={cards}
      keyExtractor={(card) => card.id}
      numColumns={columns}
      contentInsetAdjustmentBehavior="automatic"
      className="bg-background"
      columnWrapperStyle={columns > 1 ? { gap: space.item } : undefined}
      contentContainerStyle={{
        paddingHorizontal: space.margin,
        paddingBottom: clearance + space.group,
        rowGap: space.margin,
        flexGrow: 1,
      }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.pulse} />
      }
      onEndReached={loadMore}
      onEndReachedThreshold={0.6}
      renderItem={({ item }) => <CardTile card={item} width={width} />}
      ListHeaderComponent={
        summary && summary.cardCount > 0 ? <VaultSummary summary={summary} /> : undefined
      }
      ListEmptyComponent={
        <View className="flex-1 items-center justify-center py-pause">
          <Text className="text-center font-display text-[22px] leading-[28px]">
            No cards saved yet
          </Text>
          <Text className="mt-stack text-center text-[15px] leading-[20px] text-muted-foreground">
            Cards you scan and save on cardpulse.app show up here.
          </Text>
        </View>
      }
      ListFooterComponent={
        loadingMore ? (
          <ActivityIndicator color={colors.pulse} style={{ paddingVertical: space.inset }} />
        ) : moreFailed ? (
          <Button variant="tinted" onPress={loadMore}>
            Load more cards
          </Button>
        ) : undefined
      }
    />
  );
}

function Skeleton() {
  const { columns, width } = useColumns(150);
  const tiles = Array.from({ length: columns * 2 }, (_, index) => index);
  return (
    <View
      className="flex-1 bg-background px-margin pt-item"
      accessibilityLabel="Loading your cards"
    >
      <View className="h-[18px] w-[120px] rounded-control bg-muted" />
      <View className="mt-stack h-[44px] w-[200px] rounded-control bg-muted" />
      <View className="mt-group flex-row flex-wrap gap-item">
        {tiles.map((tile) => (
          <View key={tile} style={{ width }}>
            <View
              className="rounded-control bg-muted"
              style={{ width, height: Math.round((width * 7) / 5) }}
            />
            <View className="mt-stack h-[16px] w-[100px] rounded-control bg-muted" />
          </View>
        ))}
      </View>
    </View>
  );
}
