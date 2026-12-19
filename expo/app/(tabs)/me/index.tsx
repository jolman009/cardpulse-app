import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/lib/supabase-auth";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";

function Row({ label, destructive, onPress }: { label: string; destructive?: boolean; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="min-h-[52px] flex-row items-center gap-item px-4 py-3 active:bg-secondary">
      <Text className={destructive ? "flex-1 text-[17px] leading-[22px] text-destructive" : "flex-1 text-[17px] leading-[22px] text-foreground"}>
        {label}
      </Text>
      <SymbolView {...symbolProps("chevron.right")} size={18} tintColor={colors.mutedForeground} />
    </Pressable>
  );
}

export default function MeScreen() {
  const router = useRouter();
  const { session } = useSession();
  const clearance = useTabBarClearance();
  const [leaving, setLeaving] = useState(false);

  async function leave() {
    setLeaving(true);
    // This phone only: the website and other devices stay signed in.
    await supabase.auth.signOut({ scope: "local" });
  }

  return (
    <ScrollView
      className="bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingHorizontal: space.margin, paddingTop: space.item, paddingBottom: clearance + space.group }}
    >
      <Text className="font-medium text-[13px] leading-[18px] text-muted-foreground">Signed in as</Text>
      <Text selectable className="mt-inline font-display text-[22px] leading-[28px] text-foreground">
        {session?.user.email ?? "Your CardPulse account"}
      </Text>
      <View className="mt-group">
        <Button variant="tinted" disabled={leaving} onPress={() => void leave()}>
          Sign out
        </Button>
      </View>

      <View className="mt-group overflow-hidden rounded-control border-hairline border-foreground/10 bg-card">
        <Row label="Privacy policy" onPress={() => router.push("/privacy")} />
        <View className="ml-4 h-hairline bg-foreground/10" />
        <Row label="Delete account" destructive onPress={() => router.push("/me/delete-account")} />
      </View>
    </ScrollView>
  );
}
