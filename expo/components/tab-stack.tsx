import { Stack } from "expo-router";
import { Platform } from "react-native";

import { platformStackOptions } from "@/components/native/stackOptions";
import { font, useThemeColors } from "@/lib/theme";

/** The stack inside one tab: its root screen gets the native header with a large title. */
export function TabStack({ title }: { title: string }) {
  const colors = useThemeColors();
  return (
    <Stack screenOptions={{ headerShown: false, ...platformStackOptions, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen
        name="index"
        options={{
          headerShown: true,
          title,
          headerLargeTitleEnabled: true,
          headerShadowVisible: false,
          headerStyle: Platform.OS === "web" ? { backgroundColor: colors.background } : undefined,
          headerTitleStyle: { fontFamily: font.bold, color: colors.foreground },
          headerLargeTitleStyle: { fontFamily: font.bold, color: colors.foreground },
        }}
      />
    </Stack>
  );
}
