import { Redirect } from "expo-router";
import { NativeTabs } from "expo-router/native-tabs";
import { View } from "react-native";

import { usePlatformTabsOptions } from "@/components/native/tabsOptions";
import { useSession } from "@/lib/supabase-auth";
import { tabs } from "@/lib/tabs";
import { useThemeColors } from "@/lib/theme";

export default function TabsLayout() {
  const { session, loading } = useSession();
  const colors = useThemeColors();
  const platform = usePlatformTabsOptions();

  if (loading) return <View className="flex-1 bg-background" />;
  if (!session) return <Redirect href="/sign-in" />;

  return (
    <NativeTabs indicatorColor={`${colors.primary}33`} {...platform} tintColor={colors.primary} labelVisibilityMode="labeled">
      {tabs.map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name}>
          <NativeTabs.Trigger.Icon sf={tab.sf} md={tab.md as never} />
          <NativeTabs.Trigger.Label>{tab.title}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
