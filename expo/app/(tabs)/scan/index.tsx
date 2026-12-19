import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Linking, Pressable, ScrollView, View } from "react-native";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { HeaderActions } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { ApiError, identifyCardPhotos } from "@/lib/api.gen";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { BackendUnavailableError } from "@/lib/lovable-api";
import { AI_PHOTO, cameraAccess, choosePhoto, photoDataUrl, photosAvailable, requestCamera, takePhoto } from "@/lib/photo";
import { resetScanDraft, setScanDraft, useScanDraft } from "@/lib/scan-draft";
import { EMPTY_FIELDS, fieldsFromIdentified } from "@/lib/scan-form";
import { space, useThemeColors } from "@/lib/theme";

type Side = "front" | "back";
const SIDES: { side: Side; label: string; hint: string }[] = [
  { side: "front", label: "Front", hint: "Take photo" },
  { side: "back", label: "Back", hint: "Optional" },
];

export default function ScanScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const clearance = useTabBarClearance();
  const draft = useScanDraft();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  // The camera is asked for only when a photo is about to be taken, after one screen that says why.
  const [primer, setPrimer] = useState<Side | null>(null);
  const [cameraOff, setCameraOff] = useState(false);

  function keep(side: Side, photo: Awaited<ReturnType<typeof takePhoto>>) {
    if (!photo) return;
    tick();
    setProblem(null);
    // A new photo is a new card: an earlier identification no longer describes it.
    setScanDraft({ [side]: photo, fields: null, confidence: null, aiValue: null, valueNote: null });
  }

  async function shoot(side: Side) {
    setProblem(null);
    try {
      const access = await cameraAccess();
      if (access === "ask") return setPrimer(side);
      if (access === "denied") return setCameraOff(true);
      keep(side, await takePhoto());
    } catch {
      setProblem("The camera didn't open. Choose a photo from your library instead.");
    }
  }

  async function allowCamera() {
    const side = primer;
    setPrimer(null);
    if (!side) return;
    try {
      if (await requestCamera()) keep(side, await takePhoto());
      else setCameraOff(true);
    } catch {
      setProblem("The camera didn't open. Choose a photo from your library instead.");
    }
  }

  async function choose(side: Side) {
    setProblem(null);
    try {
      keep(side, await choosePhoto());
    } catch {
      setProblem("Your photo library didn't open. Try again.");
    }
  }

  async function identify() {
    if (!draft.front || busy) return;
    setBusy(true);
    setProblem(null);
    try {
      const [front, back] = await Promise.all([
        photoDataUrl(draft.front, AI_PHOTO),
        draft.back ? photoDataUrl(draft.back, AI_PHOTO) : Promise.resolve(null),
      ]);
      const card = await identifyCardPhotos({ front, back });
      setScanDraft({
        fields: fieldsFromIdentified(card),
        confidence: card.confidence,
        aiValue: card.estimatedValue,
        valueNote: card.valueNote,
      });
      router.push("/scan/review");
    } catch (error) {
      setProblem(
        error instanceof BackendUnavailableError
          ? "Cards can't be read in this preview. Open the app from the main project."
          : error instanceof ApiError && error.status === 429
            ? "Too many cards at once. Wait a moment and try again."
            : error instanceof ApiError && error.status === 402
              ? "Card reading is paused for this account. You can still enter the details yourself."
              : "The card wasn't read. Check your connection and try again, or enter the details yourself.",
      );
    } finally {
      setBusy(false);
    }
  }

  function typeItIn() {
    if (!draft.fields) setScanDraft({ fields: EMPTY_FIELDS, confidence: null, aiValue: null, valueNote: null });
    router.push("/scan/review");
  }

  if (primer) {
    return (
      <View className="flex-1 justify-center bg-background px-margin" style={{ paddingBottom: clearance }}>
        <Text accessibilityRole="header" className="text-center font-display text-[22px] leading-[28px]">
          Photograph your card
        </Text>
        <Text className="mt-stack text-center text-[15px] leading-[20px] text-muted-foreground">
          CardPulse uses the camera to take a photo of the card, read it and save it to your Vault. Photos are taken only when you tap.
        </Text>
        <Button className="mt-group" onPress={() => void allowCamera()}>
          Continue
        </Button>
      </View>
    );
  }

  const started = Boolean(draft.front || draft.back || draft.fields);

  return (
    <ScrollView
      className="bg-background"
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, paddingTop: space.item, paddingBottom: clearance + space.group }}
    >
      {started ? (
        <HeaderActions
          actions={[
            {
              icon: "arrow.counterclockwise",
              label: "Start over",
              onPress: () => {
                resetScanDraft();
                setProblem(null);
                setCameraOff(false);
              },
            },
          ]}
        />
      ) : null}

      {photosAvailable ? (
        <View className="flex-row gap-item">
          {SIDES.map(({ side, label, hint }) => {
            const photo = draft[side];
            return (
              <View key={side} className="flex-1">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={photo ? `Retake the ${side} photo` : `Take a photo of the ${side}`}
                  disabled={busy}
                  onPress={() => void shoot(side)}
                  className="overflow-hidden rounded-card border-hairline border-pulse/60 bg-card active:opacity-80"
                  style={{ aspectRatio: 5 / 7 }}
                >
                  {photo ? (
                    <Image source={{ uri: photo.uri }} style={{ width: "100%", height: "100%" }} contentFit="cover" accessibilityLabel={`${label} of the card`} />
                  ) : (
                    <View className="flex-1 items-center justify-center gap-inline px-inset">
                      <Text className="font-display text-[17px] leading-[22px]">{label}</Text>
                      <Text className="text-center text-[13px] leading-[18px] text-muted-foreground">{hint}</Text>
                    </View>
                  )}
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Choose the ${side} photo from your library`}
                  disabled={busy}
                  onPress={() => void choose(side)}
                  className="min-h-[44px] items-center justify-center active:opacity-60"
                >
                  <Text className="font-medium text-[15px] leading-[20px] text-primary">Choose from library</Text>
                </Pressable>
              </View>
            );
          })}
        </View>
      ) : (
        <View className="rounded-card bg-card p-inset">
          <Text className="font-display text-[17px] leading-[22px]">Photos need the newest CardPulse app</Text>
          <Text className="mt-inline text-[15px] leading-[20px] text-muted-foreground">
            This version of the app can't take or choose photos. Update the app, or enter the card's details yourself.
          </Text>
        </View>
      )}

      {cameraOff ? (
        <View className="mt-item rounded-card bg-card p-inset">
          <Text className="text-[15px] leading-[20px]">Camera access is off for CardPulse. Turn it on in Settings, or choose a photo from your library.</Text>
          <Button variant="tinted" className="mt-item" onPress={() => void Linking.openSettings()}>
            Open Settings
          </Button>
        </View>
      ) : null}

      <View className="mt-group gap-stack">
        {busy ? (
          <View className="flex-row items-center justify-center gap-stack" accessibilityLiveRegion="polite">
            <ActivityIndicator color={colors.pulse} />
            <Text className="text-[15px] leading-[20px] text-muted-foreground">Reading your card. This takes a few seconds.</Text>
          </View>
        ) : problem ? (
          <Text className="text-center text-[15px] leading-[20px] text-destructive" accessibilityLiveRegion="polite">
            {problem}
          </Text>
        ) : !draft.front && photosAvailable ? (
          <Text className="text-center text-[15px] leading-[20px] text-muted-foreground">Add a photo of the front to identify the card.</Text>
        ) : null}

        {photosAvailable ? (
          <Button
            disabled={!draft.front || busy}
            accessibilityState={{ disabled: !draft.front || busy, busy }}
            className={!draft.front || busy ? "opacity-40" : undefined}
            onPress={() => void identify()}
          >
            {busy ? "Reading card" : draft.fields && draft.confidence != null ? "Identify again" : "Identify card"}
          </Button>
        ) : null}
        {draft.fields ? (
          <Button variant="tinted" disabled={busy} onPress={typeItIn}>
            Continue to review
          </Button>
        ) : (
          <Button variant="ghost" disabled={busy} onPress={typeItIn}>
            Enter details myself
          </Button>
        )}
      </View>
    </ScrollView>
  );
}
