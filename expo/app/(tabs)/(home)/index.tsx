import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, Linking, Pressable, RefreshControl, ScrollView, View } from "react-native";

import { CardLink } from "@/components/card-link";
import { CardRow } from "@/components/card-row";
import { CardTile, type VaultCard } from "@/components/card-tile";
import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Text } from "@/components/ui/Text";
import { ValueBars } from "@/components/value-bars";
import { VaultSummary } from "@/components/vault-summary";
import type { GetVaultSummaryOutput } from "@/lib/api.gen";
import { BackendUnavailableError } from "@/lib/lovable-api";
import { getVaultSummary, listCards } from "@/lib/sample-data";
import { vaultVersion } from "@/lib/scan-draft";
import { WEBSITE } from "@/lib/tabs";
import { space, useThemeColors } from "@/lib/theme";

type Status = "loading" | "ready" | "failed" | "unavailable";
const SHOWN = 5;
const TILE = 132;

/** Verification status, with the grade when the card has one — the same line the website shows. */
function cardMeta(card: VaultCard): string | undefined {
  // A backend that has not been updated yet sends no status; show the grade alone, or nothing.
  const status = (card.verificationLabel as string | undefined) ?? "";
  const grade = card.grade ? [card.gradingCompany, card.grade].filter(Boolean).join(" ") : "";
  return [status, grade].filter(Boolean).join(" · ") || undefined;
}

export default function HomeScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const clearance = useTabBarClearance();
  const [status, setStatus] = useState<Status>("loading");
  const [summary, setSummary] = useState<GetVaultSummaryOutput | null>(null);
  const [recent, setRecent] = useState<VaultCard[]>([]);
  const [top, setTop] = useState<VaultCard[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [newest, valued, totals] = await Promise.all([
        listCards({ sort: "recent", limit: SHOWN }),
        listCards({ sort: "value", limit: SHOWN }),
        getVaultSummary(),
      ]);
      setRecent(newest.cards.slice(0, SHOWN));
      setTop(valued.cards.slice(0, SHOWN));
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

  // A backend that has not been updated yet sends no value history.
  const series = (summary?.valueSeries as number[] | undefined) ?? [];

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
          <View className="mt-item h-[56px] rounded-control bg-muted" />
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
            <Card className="px-inset pb-inset">
              <VaultSummary summary={summary} />
              <ValueBars series={series} />
              <Text className="mt-stack text-[12px] leading-[16px] text-muted-foreground">
                {series.length > 0 ? "Collection total after each of your latest value updates" : "Value history appears here as values are saved"}
              </Text>
              <View className="mt-item flex-row gap-item">
                <Button
                  variant="tinted"
                  className="flex-1"
                  accessibilityRole="link"
                  accessibilityHint="Opens on cardpulse.app"
                  onPress={() => void Linking.openURL(`${WEBSITE}/analytics`)}
                >
                  Analytics
                </Button>
                <Button
                  variant="tinted"
                  className="flex-1"
                  accessibilityRole="link"
                  accessibilityHint="Opens on cardpulse.app"
                  onPress={() => void Linking.openURL(`${WEBSITE}/advisor`)}
                >
                  Vault Advisor
                </Button>
              </View>
              <Text className="mt-stack text-center text-[12px] leading-[16px] text-muted-foreground">Both open on cardpulse.app</Text>
            </Card>
          </View>

          <View className="mt-group flex-row items-center justify-between pl-margin pr-[8px]">
            <Text accessibilityRole="header" className="flex-1 font-display text-[20px] leading-[26px] text-foreground">
              Top holdings
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="View all cards in the Vault"
              className="min-h-[44px] min-w-[44px] items-center justify-center rounded-control px-[12px] active:bg-secondary"
              onPress={() => router.navigate("/vault")}
            >
              <Text className="text-[15px] leading-[20px] text-primary">View all</Text>
            </Pressable>
          </View>
          <FlatList
            horizontal
            data={top}
            keyExtractor={(card) => card.id}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: space.margin, paddingTop: space.stack, gap: space.item }}
            renderItem={({ item }) => (
              <CardLink card={item} style={{ width: TILE }}>
                <CardTile card={item} width={TILE} meta={cardMeta(item)} />
              </CardLink>
            )}
          />

          <Text accessibilityRole="header" className="mt-group px-margin font-display text-[20px] leading-[26px] text-foreground">
            Recently added
          </Text>
          <View className="mt-stack gap-stack px-margin">
            {recent.map((card) => (
              <CardLink key={card.id} card={card}>
                <CardRow card={card} meta={cardMeta(card)} />
              </CardLink>
            ))}
          </View>
        </>
      ) : (
        <View className="flex-1 items-center justify-center px-margin">
          <Text className="text-center font-display text-[22px] leading-[28px]">No cards saved yet</Text>
          <Text className="mt-stack text-center text-[15px] leading-[20px] text-muted-foreground">
            Scan your first card to start tracking its value.
          </Text>
          <Button className="mt-group min-w-[160px]" onPress={() => router.navigate("/scan")}>
            Scan a card
          </Button>
        </View>
      )}
    </ScrollView>
  );
}
