import { Redirect, useRouter } from "expo-router";
import { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, type TextInputInstance, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GoogleButton } from "@/components/google-button";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { lovable, NativeSignInError } from "@/integrations/lovable";
import { readable } from "@/lib/layout";
import { useSession } from "@/lib/sample-data";
import { signIn } from "@/lib/supabase-auth";
import { space } from "@/lib/theme";

export default function SignInScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { session } = useSession();
  const passwordRef = useRef<TextInputInstance>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  if (session) return <Redirect href="/" />;

  async function submit() {
    if (busy) return;
    const address = email.trim();
    if (!address || !password) {
      setProblem("Enter your email and password.");
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      await signIn(address, password);
    } catch {
      setProblem("That email and password didn't match a CardPulse account.");
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    const result = await lovable.auth.signInWithOAuth("google");
    setBusy(false);
    if (!result.error) return;
    if (result.error instanceof NativeSignInError && result.error.code === "cancelled") return;
    setProblem("Google sign-in didn't finish. Try again.");
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          ...readable,
          flexGrow: 1,
          justifyContent: "center",
          paddingHorizontal: space.margin,
          paddingTop: insets.top + space.group,
          paddingBottom: insets.bottom + space.group,
        }}
      >
        <View accessible accessibilityRole="header" accessibilityLabel="CardPulse" className="flex-row items-baseline">
          <Text className="font-display text-[40px] leading-[48px] tracking-tight text-foreground">Card</Text>
          <Text className="font-display text-[40px] leading-[48px] tracking-tight text-pulse">Pulse</Text>
        </View>
        <Text className="mt-stack text-[17px] leading-[22px] text-muted-foreground">
          Sign in with your cardpulse.app account to see your saved cards.
        </Text>

        <View className="mt-group gap-item">
          <Input
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            accessibilityLabel="Email"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="emailAddress"
            autoComplete="email"
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
            className="min-h-[48px]"
          />
          <Input
            ref={passwordRef}
            value={password}
            onChangeText={setPassword}
            placeholder="Password"
            accessibilityLabel="Password"
            secureTextEntry
            textContentType="password"
            autoComplete="current-password"
            returnKeyType="go"
            onSubmitEditing={submit}
            className="min-h-[48px]"
          />
          {problem ? (
            <Text accessibilityRole="alert" className="text-[15px] leading-[20px] text-destructive">
              {problem}
            </Text>
          ) : null}
          <Button onPress={submit} disabled={busy} className="min-h-[48px]">
            {busy ? "Signing in…" : "Sign in"}
          </Button>
        </View>

        <View className="mt-group">
          <GoogleButton onPress={google} disabled={busy} />
        </View>

        <View className="mt-group items-center">
          <Text className="text-center text-[13px] leading-[18px] text-muted-foreground">
            Signing in means your collection is handled as our privacy policy describes.
          </Text>
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push("/privacy")}
            className="min-h-[44px] min-w-[44px] items-center justify-center px-4 active:opacity-70"
          >
            <Text className="font-medium text-[15px] leading-[20px] text-primary">Privacy policy</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
