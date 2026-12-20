import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, RefreshControl, View } from "react-native";

import { CardLink } from "@/components/card-link";
import { CardRow } from "@/components/card-row";
import { CardTile, type VaultCard } from "@/components/card-tile";
import { useTabBarClearance } from "@/components/floating-tab-bar";
import { HeaderActions, MenuButton, SegmentedControl } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import type { ListCardsInput, ListContainersOutput } from "@/lib/api.gen";
import { listCards, listContainers } from "@/lib/sample-data";
import { useColumns } from "@/lib/layout";
import { BackendUnavailableError } from "@/lib/lovable-api";
import { vaultVersion } from "@/lib/scan-draft";
import { space, useThemeColors } from "@/lib/theme";

type Status = "loading" | "ready" | "failed" | "unavailable";
type CardStatus = NonNullable<ListCardsInput["status"]>;
type Sort = NonNullable<ListCardsInput["sort"]>;
type Container = ListContainersOutput["containers"][number];

// Same sports, groups and orders as the website's Vault.
const SPORTS = ["Baseball", "Basketball", "Football", "Hockey", "Soccer", "Other"];
const STATUSES: { label: string; value: CardStatus }[] = [
  { label: "All", value: "all" },
  { label: "For trade", value: "forTrade" },
  { label: "Graded", value: "graded" },
  { label: "Raw", value: "raw" },
];
const SORTS: { label: string; value: Sort }[] = [
  { label: "Newest first", value: "recent" },
  { label: "Highest value", value: "value" },
  { label: "Oldest year", value: "year" },
  { label: "Player A to Z", value: "player" },
];
const KINDS: Record<string, string> = { binder: "binder", box: "box", slab_case: "slab case", collection: "collection" };
const SEARCH_DELAY = 350;

function containerLabel(container: Container): string {
  const kind = KINDS[container.type];
  return kind ? `${container.name}, ${kind}` : container.name;
}

export default function VaultScreen() {
  const clearance = useTabBarClearance();
  const colors = useThemeColors();
  const grid = useColumns(150);

  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [cardStatus, setCardStatus] = useState<CardStatus>("all");
  const [sport, setSport] = useState<string | null>(null);
  const [containerId, setContainerId] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>("recent");
  const [view, setView] = useState<"grid" | "list">("grid");

  const [status, setStatus] = useState<Status>("loading");
  const [cards, setCards] = useState<VaultCard[]>([]);
  const [total, setTotal] = useState(0);
  const [containers, setContainers] = useState<Container[]>([]);
  const [nextOffset, setNextOffset] = useState<number | null>(null);
  const [updating, setUpdating] = useState(false);
  const [updateFailed, setUpdateFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreFailed, setMoreFailed] = useState(false);
  const busyMore = useRef(false);
  const latest = useRef(0);

  // Typing waits a moment before it searches, so each letter isn't its own request.
  useEffect(() => {
    const timer = setTimeout(() => setQ(text.trim()), SEARCH_DELAY);
    return () => clearTimeout(timer);
  }, [text]);

  const query = useMemo<ListCardsInput>(
    () => ({
      ...(q ? { q } : {}),
      ...(cardStatus !== "all" ? { status: cardStatus } : {}),
      ...(sport ? { sport } : {}),
      ...(containerId ? { containerId } : {}),
      sort,
    }),
    [q, cardStatus, sport, containerId, sort],
  );
  const filtering = Boolean(q || cardStatus !== "all" || sport || containerId);

  const load = useCallback(async (input: ListCardsInput) => {
    // Only the newest request may fill the list: an older, slower answer must not overwrite it.
    const request = ++latest.current;
    setUpdating(true);
    try {
      const page = await listCards(input);
      if (request !== latest.current) return;
      setCards(page.cards);
      setTotal(page.total);
      setNextOffset(page.nextOffset);
      setMoreFailed(false);
      setUpdateFailed(false);
      setStatus("ready");
    } catch (error) {
      if (request !== latest.current) return;
      setUpdateFailed(true);
      setStatus((current) => (current === "ready" ? current : error instanceof BackendUnavailableError ? "unavailable" : "failed"));
    } finally {
      if (request === latest.current) setUpdating(false);
    }
  }, []);

  useEffect(() => {
    void load(query);
  }, [load, query]);

  const loadContainers = useCallback(async () => {
    try {
      setContainers((await listContainers()).containers);
    } catch {
      // The Vault still works without the binder list; pull to refresh asks again.
    }
  }, []);

  useEffect(() => {
    void loadContainers();
  }, [loadContainers]);

  // A card saved from the Scan tab shows up the next time the Vault is opened.
  const seen = useRef(vaultVersion());
  useFocusEffect(
    useCallback(() => {
      if (seen.current === vaultVersion()) return;
      seen.current = vaultVersion();
      void load(query);
      void loadContainers();
    }, [load, loadContainers, query]),
  );

  async function refresh() {
    setRefreshing(true);
    await Promise.all([load(query), loadContainers()]);
    setRefreshing(false);
  }

  async function loadMore() {
    if (nextOffset == null || busyMore.current) return;
    busyMore.current = true;
    setLoadingMore(true);
    setMoreFailed(false);
    const request = latest.current;
    try {
      const page = await listCards({ ...query, offset: nextOffset });
      if (request !== latest.current) return;
      setCards((current) => {
        const seen = new Set(current.map((card) => card.id));
        return [...current, ...page.cards.filter((card) => !seen.has(card.id))];
      });
      setNextOffset(page.nextOffset);
    } catch {
      if (request === latest.current) setMoreFailed(true);
    } finally {
      busyMore.current = false;
      setLoadingMore(false);
    }
  }

  function clearFilters() {
    setText("");
    setQ("");
    setCardStatus("all");
    setSport(null);
    setContainerId(null);
  }

  if (status === "loading") return <Skeleton />;

  if (status !== "ready") {
    return (
      <View className="flex-1 items-center justify-center bg-background px-margin">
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
              void load(query);
            }}
          >
            Try again
          </Button>
        ) : null}
      </View>
    );
  }

  const container = containers.find((item) => item.id === containerId);
  const columns = view === "grid" ? grid.columns : 1;

  const header = (
    <View className="gap-item pb-stack pt-item">
      <Input
        value={text}
        onChangeText={setText}
        placeholder="Search player, team or set"
        accessibilityLabel="Search your cards"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        clearButtonMode="while-editing"
      />
      <SegmentedControl options={STATUSES} value={cardStatus} onChange={setCardStatus} />
      {/* Above the rows that follow, so an open menu in Quick view is not covered by them. */}
      <View className="flex-row flex-wrap justify-end gap-x-[24px] gap-y-stack" style={{ zIndex: 2 }}>
        <MenuButton
          label={sport ?? "All sports"}
          actions={[{ label: "All sports", onPress: () => setSport(null) }, ...SPORTS.map((name) => ({ label: name, onPress: () => setSport(name) }))]}
        />
        <MenuButton
          label={container ? container.name : "All binders and boxes"}
          actions={[
            { label: "All binders and boxes", onPress: () => setContainerId(null) },
            ...containers.map((item) => ({ label: containerLabel(item), onPress: () => setContainerId(item.id) })),
          ]}
        />
      </View>
      <View className="min-h-[44px] flex-row items-center justify-between gap-item">
        <Text className="flex-1 text-[15px] leading-[20px] text-muted-foreground" accessibilityLiveRegion="polite">
          {updateFailed
            ? "The list didn't update."
            : updating
              ? "Updating your cards"
              : filtering
                ? `${total} ${total === 1 ? "card" : "cards"} found`
                : `${total} ${total === 1 ? "card" : "cards"}`}
        </Text>
        {updateFailed ? (
          <TextButton label="Try again" onPress={() => void load(query)} />
        ) : filtering ? (
          <TextButton label="Clear filters" onPress={clearFilters} />
        ) : null}
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <HeaderActions
        actions={[
          {
            icon: "arrow.up.arrow.down",
            label: "Sort",
            menu: SORTS.map((option) => ({
              label: option.label,
              ...(option.value === sort ? { icon: "checkmark" as const } : {}),
              onPress: () => setSort(option.value),
            })),
          },
          view === "grid"
            ? { icon: "list.bullet", label: "Show as list", onPress: () => setView("list") }
            : { icon: "square.grid.2x2", label: "Show as grid", onPress: () => setView("grid") },
        ]}
      />
      <FlatList
        key={`${view}-${columns}`}
        data={cards}
        keyExtractor={(card) => card.id}
        numColumns={columns}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        className="bg-background"
        columnWrapperStyle={columns > 1 ? { gap: space.item } : undefined}
        contentContainerStyle={{
          paddingHorizontal: space.margin,
          paddingBottom: clearance + space.group,
          rowGap: view === "grid" ? space.margin : space.item,
          flexGrow: 1,
        }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.pulse} />}
        onEndReached={loadMore}
        onEndReachedThreshold={0.6}
        renderItem={({ item }) =>
          view === "grid" ? (
            <CardLink card={item} style={{ width: grid.width }}>
              <CardTile card={item} width={grid.width} />
            </CardLink>
          ) : (
            <CardLink card={item}>
              <CardRow card={item} />
            </CardLink>
          )
        }
        ListHeaderComponent={header}
        ListHeaderComponentStyle={{ zIndex: 1 }}
        ListEmptyComponent={
          <View className="flex-1 items-center justify-center py-pause">
            <Text className="text-center font-display text-[22px] leading-[28px]">{filtering ? "No cards match" : "No cards saved yet"}</Text>
            <Text className="mt-stack text-center text-[15px] leading-[20px] text-muted-foreground">
              {filtering ? "Try a different search or fewer filters." : "Cards you add from the Scan tab show up here."}
            </Text>
            {filtering ? (
              <Button className="mt-group min-w-[160px]" onPress={clearFilters}>
                Clear filters
              </Button>
            ) : null}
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
    </KeyboardAvoidingView>
  );
}

function TextButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="min-h-[44px] min-w-[44px] items-end justify-center active:opacity-60">
      <Text className="font-medium text-[15px] leading-[20px] text-primary">{label}</Text>
    </Pressable>
  );
}

function Skeleton() {
  const { columns, width } = useColumns(150);
  const tiles = Array.from({ length: columns * 2 }, (_, index) => index);
  return (
    <View className="flex-1 bg-background px-margin pt-item" accessibilityLabel="Loading your cards">
      <View className="h-[44px] rounded-control bg-muted" />
      <View className="mt-item h-[32px] rounded-control bg-muted" />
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
