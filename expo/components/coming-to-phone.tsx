import { Linking, ScrollView } from "react-native";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { EmptyState } from "@/components/native/EmptyState";
import { WEBSITE } from "@/lib/tabs";

/** A tab whose screen is not in the phone app yet: says so and opens the same screen on the website. */
export function ComingToPhone({ title, description, path, action }: { title: string; description: string; path: string; action: string }) {
  const clearance = useTabBarClearance();
  return (
    <ScrollView
      className="bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ flexGrow: 1, paddingBottom: clearance }}
    >
      <EmptyState title={title} description={description} action={{ label: action, onPress: () => void Linking.openURL(`${WEBSITE}${path}`) }} />
    </ScrollView>
  );
}
