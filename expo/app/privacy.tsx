import { Stack } from "expo-router";
import { Linking, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { WEBSITE } from "@/lib/tabs";
import { font, space, useThemeColors } from "@/lib/theme";

const SECTIONS: { title: string; body: string }[] = [
  {
    title: "Who runs CardPulse",
    body: "CardPulse is operated by Jolman Press. For privacy questions, write to jolmanpress@gmail.com.",
  },
  {
    title: "What we keep",
    body: "Your email address and sign-in details, and the collection you build: card photos, card details, grades, what you paid, values and value history, binders, boxes and any share links you create. Lovable Cloud stores this for us.",
  },
  {
    title: "Camera and photos",
    body: "The app uses your camera or photo library only when you choose to add a card photo. To read a card, the photos you submit are sent through the Lovable AI Gateway to an AI provider such as OpenAI. Keep people, addresses and other personal details out of card photos.",
  },
  {
    title: "Signing in with Google",
    body: "If you choose Google sign-in, Google handles that sign-in under its own privacy policy and tells us your email address.",
  },
  {
    title: "Sharing",
    body: "Your collection is private to your account. A card or binder becomes visible to other people only through a share link you turn on, and you can turn it off again.",
  },
  {
    title: "Deleting your account",
    body: "Go to Me, then Delete account. This permanently removes your account, cards, photos, value history, binders, boxes and share links. You can also ask by email at jolmanpress@gmail.com.",
  },
];

export default function PrivacyScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: "Privacy policy",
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
          paddingHorizontal: space.margin,
          paddingTop: space.item,
          paddingBottom: insets.bottom + space.group,
          gap: space.margin,
        }}
      >
        <Text className="text-[17px] leading-[24px] text-muted-foreground">
          How CardPulse handles your account and your collection in this app.
        </Text>
        {SECTIONS.map((section) => (
          <View key={section.title} className="gap-stack">
            <Text accessibilityRole="header" className="font-display text-[17px] leading-[22px] text-foreground">
              {section.title}
            </Text>
            <Text selectable className="text-[16px] leading-[24px] text-foreground">
              {section.body}
            </Text>
          </View>
        ))}
        <Button variant="tinted" accessibilityRole="link" onPress={() => void Linking.openURL(`${WEBSITE}/privacy`)}>
          Read the full policy on cardpulse.app
        </Button>
      </ScrollView>
    </>
  );
}
