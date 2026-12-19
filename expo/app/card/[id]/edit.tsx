import { Redirect, Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { MenuButton, Toggle } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { ApiError, getCard, updateCard } from "@/lib/api.gen";
import { type EditFields, fieldsFromCard, toUpdateCardInput, valueChanged } from "@/lib/card-edit";
import { storeCard, useStoredCard } from "@/lib/card-store";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { BackendUnavailableError } from "@/lib/lovable-api";
import { markVaultChanged } from "@/lib/scan-draft";
import { type FieldErrors, SPORTS, validateFields } from "@/lib/scan-form";
import { useSession } from "@/lib/supabase-auth";
import { font, space, useThemeColors } from "@/lib/theme";

type TextField = Exclude<keyof EditFields, "category" | "notes" | "forTrade">;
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

export default function EditCardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { session, loading: sessionLoading } = useSession();
  const card = useStoredCard(id);
  const [fields, setFields] = useState<EditFields | null>(card ? fieldsFromCard(card) : null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  // Opened directly (a reload): fetch the card the details screen would have loaded.
  useEffect(() => {
    if (card || !session) return;
    getCard({ id }).then(storeCard, () => setLoadFailed(true));
  }, [card, session, id]);
  useEffect(() => {
    if (card && !fields) setFields(fieldsFromCard(card));
  }, [card, fields]);

  if (!sessionLoading && !session) return <Redirect href="/sign-in" />;

  const set = <K extends keyof EditFields>(key: K, value: EditFields[K]) => {
    setFields((current) => (current ? { ...current, [key]: value } : current));
    if (key in errors) setErrors((current) => ({ ...current, [key]: undefined }));
    setProblem(null);
  };

  async function save() {
    if (saving || !fields) return;
    const found = validateFields(fields);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setProblem("Fix the highlighted details, then save.");
      return;
    }
    setSaving(true);
    setProblem(null);
    try {
      const saved = await updateCard(toUpdateCardInput(id, fields));
      storeCard(saved.card);
      markVaultChanged();
      success();
      toast.show({ message: "Card saved", symbol: "checkmark.circle.fill" });
      if (saved.note) toast.show({ message: saved.note });
      router.back();
    } catch (error) {
      setProblem(
        error instanceof BackendUnavailableError
          ? "Cards can't be saved in this preview. Open the app from the main project."
          : error instanceof ApiError && error.status === 404
            ? "This card is no longer in your Vault."
            : error instanceof ApiError && error.status === 400
              ? "The card wasn't saved because a detail couldn't be used. Check the details and try again."
              : "The card wasn't saved. Check your connection and try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: "Edit card",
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
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ ...readable, flexGrow: 1, paddingHorizontal: space.margin, paddingTop: space.item, paddingBottom: insets.bottom + space.group }}
      >
        {!fields || !card ? (
          loadFailed ? (
            <View className="flex-1 items-center justify-center">
              <Text className="text-center font-display text-[22px] leading-[28px]">This card didn't load</Text>
              <Text className="mt-stack text-center text-[15px] leading-[20px] text-muted-foreground">Go back and open the card again.</Text>
            </View>
          ) : (
            <View accessibilityLabel="Loading this card" className="gap-item">
              {[0, 1, 2, 3, 4, 5].map((row) => (
                <View key={row} className="h-[44px] rounded-control bg-muted" />
              ))}
            </View>
          )
        ) : (
          <>
            <View>
              {FIELDS.map(({ key, label, keyboard, words }) => (
                <View key={key}>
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
                  ) : key === "estimatedValue" ? (
                    <Text className="pb-stack text-right text-[13px] leading-[18px] text-pulse">
                      {valueChanged(card, fields.estimatedValue)
                        ? fields.estimatedValue.trim()
                          ? "Saved as your value"
                          : "The value will be cleared"
                        : card.estimatedValue != null
                          ? (card.valueSourceLabel ?? "Estimate")
                          : "No value yet"}
                    </Text>
                  ) : null}
                  <View className="h-hairline bg-foreground/10" />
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
              <View className="h-hairline bg-foreground/10" />
              <View className="py-stack">
                <Toggle label="For trade" detail="Shown in your Showcase without what you paid or your notes." value={fields.forTrade} onChange={(on) => set("forTrade", on)} />
              </View>
            </View>

            <Text accessibilityRole="header" className="mt-group font-display text-[20px] leading-[26px] text-foreground">
              Notes
            </Text>
            <Input
              value={fields.notes}
              onChangeText={(text) => set("notes", text)}
              accessibilityLabel="Notes"
              placeholder="Where you got it, flaws, anything worth remembering"
              multiline
              maxLength={4000}
              textAlignVertical="top"
              className="mt-stack min-h-[120px] text-[16px] leading-[22px]"
            />

            <View className="mt-group gap-stack">
              {problem ? (
                <Text className="text-center text-[15px] leading-[20px] text-destructive" accessibilityLiveRegion="polite">
                  {problem}
                </Text>
              ) : null}
              <Button disabled={saving} accessibilityState={{ disabled: saving, busy: saving }} className={saving ? "opacity-40" : undefined} onPress={() => void save()}>
                {saving ? "Saving" : "Save changes"}
              </Button>
            </View>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
