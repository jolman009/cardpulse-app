import { Redirect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CardTile, type VaultCard } from "@/components/card-tile";
import { HeaderActions } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { type GetVaultSummaryOutput, getVaultSummary, listCards } from "@/lib/api.gen";
import { useColumns } from "@/lib/layout";
import { BackendUnavailableError } from "@/lib/lovable-api";
import { money } from "@/lib/money";
import { signOut, useSession } from "@/lib/supabase-auth";
import { space, useThemeColors } from "@/lib/theme";

type Status = "loading" | "ready" | "failed" | "unavailable";

export default function VaultScreen() {
  const { session, loading } = useSession();
  if (loading) return <Skeleton />;
  if (!session) return <Redirect href="/sign-in" />;
  return <Vault key={session.user.id} />;
}

function Vault() {
  const insets = useSafeAreaInsets();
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

  const actions = (
    <HeaderActions
      actions={[{ icon: "person.crop.circle", android: "account_circle", label: "Account", menu: [{ label: "Sign out", onPress: () => void signOut() }] }]}
    />
  );

  if (status === "loading") {
    return (
      <>
        {actions}
        <Skeleton />
      </>
    );
  }

  if (status !== "ready") {
    return (
      <View className="flex-1 items-center justify-center bg-background px-margin">
        {actions}
        <Text className="text-center font-display text-[22px] leading-[28px]">
          {status === "unavailable" ? "Your cards can't load in this preview" : "Your cards didn't load"}
        </Text>
        <Text className="mt-stack text-center text-[15px] leading-[20px] text-muted-foreground">
          {status === "unavailable" ? "Open the app from the main project to see your Vault." : "Check your connection and try again."}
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
    <>
      {actions}
      <FlatList
        key={columns}
        data={cards}
        keyExtractor={(card) => card.id}
        numColumns={columns}
        contentInsetAdjustmentBehavior="automatic"
        className="bg-background"
        columnWrapperStyle={columns > 1 ? { gap: space.item } : undefined}
        contentContainerStyle={{ paddingHorizontal: space.margin, paddingBottom: insets.bottom + space.group, rowGap: space.margin, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.pulse} />}
        onEndReached={loadMore}
        onEndReachedThreshold={0.6}
        renderItem={({ item }) => <CardTile card={item} width={width} />}
        ListHeaderComponent={summary && summary.cardCount > 0 ? <Summary summary={summary} /> : undefined}
        ListEmptyComponent={
          <View className="flex-1 items-center justify-center py-pause">
            <Text className="text-center font-display text-[22px] leading-[28px]">No cards saved yet</Text>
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
    </>
  );
}

function Summary({ summary }: { summary: GetVaultSummaryOutput }) {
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

function Skeleton() {
  const { columns, width } = useColumns(150);
  const tiles = Array.from({ length: columns * 2 }, (_, index) => index);
  return (
    <View className="flex-1 bg-background px-margin pt-item" accessibilityLabel="Loading your cards">
      <View className="h-[18px] w-[120px] rounded-control bg-muted" />
      <View className="mt-stack h-[44px] w-[200px] rounded-control bg-muted" />
      <View className="mt-group flex-row flex-wrap gap-item">
        {tiles.map((tile) => (
          <View key={tile} style={{ width }}>
            <View className="rounded-control bg-muted" style={{ width, height: Math.round((width * 7) / 5) }} />
            <View className="mt-stack h-[16px] w-[100px] rounded-control bg-muted" />
          </View>
        ))}
      </View>
    </View>
  );
}
