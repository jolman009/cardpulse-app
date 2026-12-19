import { Image } from "expo-image";
import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { MenuButton } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { ApiError, createCard } from "@/lib/api.gen";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { BackendUnavailableError } from "@/lib/lovable-api";
import { money } from "@/lib/money";
import { photoDataUrl, VAULT_PHOTO } from "@/lib/photo";
import { markVaultChanged, resetScanDraft, setScanDraft, useScanDraft } from "@/lib/scan-draft";
import { EMPTY_FIELDS, type FieldErrors, type ScanFields, SPORTS, toCreateCardInput, validateFields } from "@/lib/scan-form";
import { font, space, useThemeColors } from "@/lib/theme";

type TextField = Exclude<keyof ScanFields, "category">;
const FIELDS: { key: TextField; label: string; keyboard?: "number-pad" | "decimal-pad"; words?: boolean }[] = [
  { key: "player", label: "Player", words: true },
  { key: "team", label: "Team", words: true },
  { key: "year", label: "Year", keyboard: "number-pad" },
  { key: "manufacturer", label: "Maker", words: true },
  { key: "setName", label: "Set", words: true },
  { key: "cardNumber", label: "Card number" },
  { key: "condition", label: "Condition" },
  { key: "gradingCompany", label: "Grader" },
  { key: "grade", label: "Grade" },
  { key: "certNumber", label: "Cert number" },
  { key: "purchasePrice", label: "Paid", keyboard: "decimal-pad" },
  { key: "estimatedValue", label: "Value", keyboard: "decimal-pad" },
];
const THUMB = 64;

export default function ReviewScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const clearance = useTabBarClearance();
  const toast = useToast();
  const draft = useScanDraft();
  const fields = draft.fields ?? EMPTY_FIELDS;
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const set = (key: keyof ScanFields, value: string | null) => {
    setScanDraft({ fields: { ...fields, [key]: value } });
    if (key in errors) setErrors((current) => ({ ...current, [key]: undefined }));
  };

  async function save() {
    if (saving) return;
    const found = validateFields(fields);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setProblem("Fix the highlighted details, then add the card.");
      return;
    }
    setSaving(true);
    setProblem(null);
    try {
      const [front, back] = await Promise.all([
        draft.front ? photoDataUrl(draft.front, VAULT_PHOTO) : Promise.resolve(null),
        draft.back ? photoDataUrl(draft.back, VAULT_PHOTO) : Promise.resolve(null),
      ]);
      const saved = await createCard(toCreateCardInput(fields, { estimatedValue: draft.aiValue, valueNote: draft.valueNote }, { front, back }));
      success();
      markVaultChanged();
      resetScanDraft();
      toast.show({ message: saved.containerName ? `Added to your Vault and ${saved.containerName}` : "Added to your Vault", symbol: "checkmark.circle.fill" });
      if (saved.filingNote) toast.show({ message: saved.filingNote });
      router.back();
    } catch (error) {
      setProblem(
        error instanceof BackendUnavailableError
          ? "Cards can't be saved in this preview. Open the app from the main project."
          : error instanceof ApiError && error.status === 400
            ? "The card wasn't saved because a photo or a detail couldn't be used. Check the details and try again."
            : "The card wasn't saved. Check your connection and try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  const typedValue = fields.estimatedValue.trim();
  const isAiValue = draft.aiValue != null && typedValue === draft.aiValue.toFixed(2);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: "Review card",
          headerBackTitle: "Scan",
          headerShadowVisible: false,
          headerStyle: Platform.OS === "web" ? { backgroundColor: colors.background } : undefined,
          headerTitleStyle: { fontFamily: font.bold, color: colors.foreground },
          headerTintColor: colors.primary,
        }}
      />
      <ScrollView
        className="bg-background"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, paddingTop: space.item, paddingBottom: clearance + space.group }}
      >
        <View className="flex-row items-center gap-item">
          {[draft.front, draft.back].map((photo, index) =>
            photo ? (
              <View
                key={photo.uri}
                className="overflow-hidden rounded-control border-hairline border-foreground/10 bg-muted"
                style={{ width: THUMB, height: Math.round((THUMB * 7) / 5) }}
              >
                <Image source={{ uri: photo.uri }} style={{ width: "100%", height: "100%" }} contentFit="cover" accessibilityLabel={index === 0 ? "Front of the card" : "Back of the card"} />
              </View>
            ) : null,
          )}
          <View className="flex-1">
            <Text className="font-display text-[17px] leading-[22px]">
              {draft.confidence != null ? `${Math.round(draft.confidence * 100)}% match` : "Your details"}
            </Text>
            <Text className="mt-inline text-[13px] leading-[18px] text-muted-foreground">
              {draft.confidence != null ? "Check every detail. AI can misread cards." : "Only the player's name is needed."}
            </Text>
          </View>
        </View>

        <View className="mt-group">
          {FIELDS.map(({ key, label, keyboard, words }) => (
            <View key={key} className="border-b-hairline border-foreground/10">
              <View className="min-h-[52px] flex-row items-center gap-item">
                <Text className="w-[104px] text-[15px] leading-[20px] text-muted-foreground">{label}</Text>
                <Input
                  value={fields[key]}
                  onChangeText={(text) => set(key, text)}
                  accessibilityLabel={label}
                  placeholder={key === "player" ? "Required" : "Not set"}
                  keyboardType={keyboard ?? "default"}
                  autoCapitalize={words ? "words" : "none"}
                  autoCorrect={false}
                  returnKeyType="done"
                  className="flex-1 bg-transparent px-0 text-right text-[17px]"
                />
              </View>
              {errors[key as keyof FieldErrors] ? (
                <Text className="pb-stack text-right text-[13px] leading-[18px] text-destructive">{errors[key as keyof FieldErrors]}</Text>
              ) : key === "estimatedValue" && typedValue ? (
                <Text className="pb-stack text-right text-[13px] leading-[18px] text-pulse">
                  {isAiValue ? `AI estimate${draft.valueNote ? `. ${draft.valueNote}` : ""}` : "Your value"}
                </Text>
              ) : null}
            </View>
          ))}
          {/* Above what follows, so the open menu in the phone view is not covered. */}
          <View className="min-h-[52px] flex-row items-center justify-between gap-item" style={{ zIndex: 2 }}>
            <Text className="w-[104px] text-[15px] leading-[20px] text-muted-foreground">Sport</Text>
            <MenuButton
              label={fields.category ?? "Not set"}
              actions={[{ label: "Not set", onPress: () => set("category", null) }, ...SPORTS.map((name) => ({ label: name, onPress: () => set("category", name) }))]}
            />
          </View>
        </View>

        <View className="mt-group gap-stack">
          {problem ? (
            <Text className="text-center text-[15px] leading-[20px] text-destructive" accessibilityLiveRegion="polite">
              {problem}
            </Text>
          ) : draft.aiValue != null && isAiValue ? (
            <Text className="text-center text-[13px] leading-[18px] text-muted-foreground">
              {money(draft.aiValue)} is an AI estimate, not an appraisal.
            </Text>
          ) : null}
          <Button disabled={saving} accessibilityState={{ disabled: saving, busy: saving }} className={saving ? "opacity-40" : undefined} onPress={() => void save()}>
            {saving ? "Adding to your Vault" : "Add to Vault"}
          </Button>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
