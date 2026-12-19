import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { Platform, Pressable, ScrollView, View } from "react-native";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { supabase } from "@/integrations/supabase/client";
import { ApiError, deleteAccount } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { BackendUnavailableError } from "@/lib/lovable-api";
import { useSession } from "@/lib/supabase-auth";
import { font, space, useThemeColors } from "@/lib/theme";

const REMOVED = [
  "Your CardPulse account and sign-in",
  "Every saved card and its photos",
  "Values, value history and pre-grade inspections",
  "Binders, boxes and share links",
];

export default function DeleteAccountScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const clearance = useTabBarClearance();
  const toast = useToast();
  const { session } = useSession();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function remove() {
    if (deleting) return;
    setDeleting(true);
    setProblem(null);
    try {
      await deleteAccount();
    } catch (error) {
      setDeleting(false);
      if (error instanceof BackendUnavailableError) setProblem("Account deletion isn't available in this preview.");
      else if (error instanceof ApiError && error.status === 401) setProblem("Your sign-in has expired. Sign out, sign in again, then delete your account.");
      else setProblem("Your account could not be deleted. Nothing was signed out. Try again.");
      return;
    }
    toast.show({ message: "Your account and collection were deleted", symbol: "checkmark.circle.fill" });
    // The account is gone; this only clears the session kept on this phone, which sends the app to sign-in.
    await supabase.auth.signOut({ scope: "local" });
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: "Delete account",
          headerBackTitle: "Me",
          headerShadowVisible: false,
          headerStyle: Platform.OS === "web" ? { backgroundColor: colors.background } : undefined,
          headerTitleStyle: { fontFamily: font.bold, color: colors.foreground },
          headerTintColor: colors.primary,
        }}
      />
      <ScrollView
        className="bg-background"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, paddingTop: space.item, paddingBottom: clearance + space.group }}
      >
        <Text className="text-[17px] leading-[24px] text-foreground">
          Deleting your account removes it from CardPulse on this phone, on cardpulse.app and everywhere else you use it.
        </Text>
        {session?.user.email ? (
          <Text selectable className="mt-stack text-[15px] leading-[20px] text-muted-foreground">
            Signed in as {session.user.email}
          </Text>
        ) : null}

        <Text accessibilityRole="header" className="mt-group font-display text-[17px] leading-[22px] text-foreground">
          What is deleted
        </Text>
        <View className="mt-stack gap-stack">
          {REMOVED.map((line) => (
            <View key={line} className="flex-row gap-stack">
              <Text className="text-[16px] leading-[24px] text-muted-foreground">•</Text>
              <Text className="flex-1 text-[16px] leading-[24px] text-foreground">{line}</Text>
            </View>
          ))}
        </View>
        <Text className="mt-item text-[15px] leading-[22px] text-muted-foreground">
          This cannot be undone, and deleted cards and photos cannot be recovered.
        </Text>

        {problem ? (
          <Text accessibilityRole="alert" className="mt-item text-[15px] leading-[20px] text-destructive">
            {problem}
          </Text>
        ) : null}

        <View className="mt-group gap-item">
          {confirming ? (
            <>
              <Text accessibilityRole="alert" className="font-display text-[17px] leading-[22px] text-foreground">
                Delete your account and everything in it?
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: deleting }}
                disabled={deleting}
                onPress={() => void remove()}
                className="min-h-[48px] items-center justify-center rounded-control bg-destructive px-4 py-3 active:opacity-90"
              >
                <Text className="font-display text-destructive-foreground">{deleting ? "Deleting…" : "Yes, delete everything"}</Text>
              </Pressable>
              <Button variant="tinted" disabled={deleting} onPress={() => router.back()} className="min-h-[48px]">
                Keep my account
              </Button>
            </>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={() => setConfirming(true)}
              className="min-h-[48px] items-center justify-center rounded-control bg-destructive/15 px-4 py-3 active:bg-destructive/20"
            >
              <Text className="font-display text-destructive">Delete my account</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </>
  );
}
