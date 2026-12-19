import { Image } from "expo-image";
import { Redirect, Stack, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Linking, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { ValueBars } from "@/components/value-bars";
import { ApiError, type GetCardOutput, getCard } from "@/lib/api.gen";
import { gainLine, setLine } from "@/lib/card-detail";
import { readable } from "@/lib/layout";
import { BackendUnavailableError } from "@/lib/lovable-api";
import { money } from "@/lib/money";
import { useSession } from "@/lib/supabase-auth";
import { WEBSITE } from "@/lib/tabs";
import { font, space, useThemeColors } from "@/lib/theme";

type Status = "loading" | "ready" | "missing" | "failed" | "unavailable";

const AI_NOTE = "AI estimate based on general market knowledge, not sold-listing data.";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function shortDate(iso: string): string {
  const date = new Date(iso);
  return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

function Photo({ uri, label }: { uri: string; label: string }) {
  return (
    <View className="flex-1 overflow-hidden rounded-control border-hairline border-foreground/10 bg-muted" style={{ aspectRatio: 5 / 7 }}>
      <Image source={{ uri }} style={{ width: "100%", height: "100%" }} contentFit="cover" transition={200} accessibilityLabel={label} />
    </View>
  );
}

function Detail({ label, value, last }: { label: string; value: string; last: boolean }) {
  return (
    <View className={last ? "min-h-[44px] flex-row items-center gap-item py-stack" : "min-h-[44px] flex-row items-center gap-item border-b-hairline border-foreground/10 py-stack"}>
      <Text className="w-[112px] text-[15px] leading-[20px] text-muted-foreground">{label}</Text>
      <Text selectable className="flex-1 text-right text-[15px] leading-[20px] text-foreground">
        {value}
      </Text>
    </View>
  );
}

export default function CardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, loading: sessionLoading } = useSession();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const [status, setStatus] = useState<Status>("loading");
  const [card, setCard] = useState<GetCardOutput | null>(null);

  const load = useCallback(async () => {
    try {
      setCard(await getCard({ id }));
      setStatus("ready");
    } catch (error) {
      if (error instanceof BackendUnavailableError) setStatus("unavailable");
      else if (error instanceof ApiError && (error.status === 404 || error.status === 400)) setStatus("missing");
      else setStatus("failed");
    }
  }, [id]);

  useEffect(() => {
    if (session) void load();
  }, [session, load]);

  if (!sessionLoading && !session) return <Redirect href="/sign-in" />;

  const gain = card ? gainLine(card.estimatedValue, card.purchasePrice) : null;
  const details: [string, string | null][] = card
    ? [
        ["Sport", card.category],
        ["Team", card.team],
        ["Year", card.year != null ? String(card.year) : null],
        ["Set", card.setName],
        ["Manufacturer", card.manufacturer],
        ["Card number", card.cardNumber ? `#${card.cardNumber}` : null],
        ["Condition", card.condition],
        ["Grading", card.grade ? [card.gradingCompany, card.grade].filter(Boolean).join(" ") : null],
        ["Cert number", card.certNumber],
        ["Status", card.verificationLabel],
        ["For trade", card.forTrade ? "Yes" : "No"],
        ["Paid", card.purchasePrice != null ? money(card.purchasePrice) : null],
        ["Filed in", card.containers.length > 0 ? card.containers.map((container) => container.name).join(", ") : null],
        ["Added", shortDate(card.createdAt)],
      ]
    : [];
  const shown = details.filter((row): row is [string, string] => Boolean(row[1]));
  const history = card?.valueHistory ?? [];
  const firstPoint = history[0];
  const lastPoint = history[history.length - 1];

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: "Card details",
          headerBackTitle: "Back",
          headerShadowVisible: false,
          headerStyle: Platform.OS === "web" ? { backgroundColor: colors.background } : undefined,
          headerTitleStyle: { fontFamily: font.bold, color: colors.foreground },
          headerTintColor: colors.primary,
        }}
      />
      <ScrollView
        className="bg-background"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          ...readable,
          flexGrow: 1,
          paddingHorizontal: space.margin,
          paddingTop: space.item,
          paddingBottom: insets.bottom + space.group,
        }}
      >
        {status === "loading" ? (
          <View accessibilityLabel="Loading this card">
            <View className="self-center rounded-control bg-muted" style={{ width: "62%", aspectRatio: 5 / 7 }} />
            <View className="mt-group h-[28px] w-[200px] rounded-control bg-muted" />
            <View className="mt-stack h-[18px] w-[150px] rounded-control bg-muted" />
            <View className="mt-group h-[40px] w-[160px] rounded-control bg-muted" />
            <View className="mt-group h-[180px] rounded-control bg-muted" />
          </View>
        ) : status !== "ready" || !card ? (
          <View className="flex-1 items-center justify-center">
            <Text className="text-center font-display text-[22px] leading-[28px]">
              {status === "missing"
                ? "This card isn't in your Vault"
                : status === "unavailable"
                  ? "This card can't load in this preview"
                  : "This card didn't load"}
            </Text>
            <Text className="mt-stack text-center text-[15px] leading-[20px] text-muted-foreground">
              {status === "missing"
                ? "It may have been removed. Go back to see your cards."
                : status === "unavailable"
                  ? "Open the app from the main project to see it."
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
        ) : (
          <>
            {card.frontPhotoUrl || card.backPhotoUrl ? (
              <View className="flex-row justify-center gap-item" style={card.frontPhotoUrl && card.backPhotoUrl ? undefined : { paddingHorizontal: "19%" }}>
                {card.frontPhotoUrl ? <Photo uri={card.frontPhotoUrl} label={`Front of the ${card.player} card`} /> : null}
                {card.backPhotoUrl ? <Photo uri={card.backPhotoUrl} label={`Back of the ${card.player} card`} /> : null}
              </View>
            ) : (
              <View className="items-center justify-center rounded-control bg-muted py-group">
                <Text className="text-[15px] leading-[20px] text-muted-foreground">No photo saved for this card</Text>
              </View>
            )}

            <Text accessibilityRole="header" selectable className="mt-group font-display text-[28px] leading-[34px] text-foreground">
              {card.player}
            </Text>
            <Text selectable className="mt-inline text-[17px] leading-[22px] text-muted-foreground">
              {setLine(card)}
            </Text>

            <Text className="mt-group font-medium text-[13px] leading-[18px] text-pulse">
              {card.estimatedValue != null ? (card.valueSourceLabel ?? "Estimated value") : "Value"}
            </Text>
            <Text
              adjustsFontSizeToFit
              numberOfLines={1}
              className={card.estimatedValue != null ? "font-display text-[34px] leading-[42px] text-foreground" : "font-display text-[22px] leading-[30px] text-muted-foreground"}
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {card.estimatedValue != null ? money(card.estimatedValue) : "No value yet"}
            </Text>
            {gain ? (
              <Text className={gain.up ? "mt-inline text-[15px] leading-[20px] text-primary" : "mt-inline text-[15px] leading-[20px] text-destructive"} style={{ fontVariant: ["tabular-nums"] }}>
                {gain.text}
              </Text>
            ) : null}
            {card.estimatedValue != null ? (
              <Text selectable className="mt-stack text-[13px] leading-[18px] text-muted-foreground">
                {card.valueNote ?? (card.valueSourceLabel === "AI estimate" || card.valueSourceLabel == null ? AI_NOTE : "Not an appraisal.")}
              </Text>
            ) : null}

            {history.length > 1 && firstPoint && lastPoint ? (
              <View className="mt-group">
                <Text accessibilityRole="header" className="mb-item font-display text-[20px] leading-[26px] text-foreground">
                  Value history
                </Text>
                <ValueBars series={history.map((point) => point.value)} subject="This card's value" />
                <View className="mt-stack flex-row justify-between">
                  <Text className="text-[13px] leading-[18px] text-muted-foreground">{shortDate(firstPoint.recordedAt)}</Text>
                  <Text className="text-[13px] leading-[18px] text-muted-foreground">{shortDate(lastPoint.recordedAt)}</Text>
                </View>
              </View>
            ) : null}

            <Text accessibilityRole="header" className="mt-group font-display text-[20px] leading-[26px] text-foreground">
              Details
            </Text>
            <View className="mt-inline">
              {shown.map(([label, value], index) => (
                <Detail key={label} label={label} value={value} last={index === shown.length - 1} />
              ))}
            </View>

            {card.notes ? (
              <>
                <Text accessibilityRole="header" className="mt-group font-display text-[20px] leading-[26px] text-foreground">
                  Notes
                </Text>
                <Text selectable className="mt-stack text-[16px] leading-[24px] text-foreground">
                  {card.notes}
                </Text>
              </>
            ) : null}

            <Button
              variant="tinted"
              className="mt-group"
              accessibilityRole="link"
              accessibilityHint="Opens on cardpulse.app"
              onPress={() => void Linking.openURL(`${WEBSITE}/card/${card.id}`)}
            >
              Edit on cardpulse.app
            </Button>
          </>
        )}
      </ScrollView>
    </>
  );
}
