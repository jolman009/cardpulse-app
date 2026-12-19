import { useState } from "react";
import { ScrollView, View } from "react-native";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/lib/supabase-auth";
import { space } from "@/lib/theme";

export default function MeScreen() {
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
    </ScrollView>
  );
}
