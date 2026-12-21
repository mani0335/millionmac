import { Image } from "expo-image";
import { Redirect } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { getAccessToken, signIn, signUp, useSession } from "@/lib/supabase-auth";
import { space } from "@/lib/theme";

export default function SignInScreen() {
  const insets = useSafeAreaInsets();
  const { session, loading } = useSession();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkEmail, setCheckEmail] = useState(false);

  if (!loading && session) return <Redirect href="/" />;

  const submit = async () => {
    const address = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(address)) return setError("Enter your email address.");
    if (password.length < 8) return setError("Use a password of at least 8 characters.");
    setError(null);
    setBusy(true);
    try {
      if (mode === "in") {
        await signIn(address, password);
      } else {
        await signUp(address, password);
        // With email confirmation on, there is no session until the link in the email is opened.
        if (!(await getAccessToken())) {
          setCheckEmail(true);
          setMode("in");
        }
      }
    } catch {
      setError(
        mode === "in"
          ? "That email and password don't match. If you just signed up, confirm your email first."
          : "Couldn't create the account. You may already have one with this email.",
      );
    } finally {
      setBusy(false);
    }
  };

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
          gap: space.group,
        }}
      >
        <View>
          <Image
            source={require("../assets/icon.png")}
            style={{ width: 84, height: 84, borderRadius: 22, marginBottom: space.inset }}
            contentFit="cover"
            accessibilityLabel="MILLIONmac logo, an infinity symbol"
          />
          <Text
            accessibilityRole="header"
            className="text-foreground"
            style={{ fontSize: 38, lineHeight: 46, fontWeight: "800", letterSpacing: 1 }}
          >
            MILLION<Text className="text-primary" style={{ fontSize: 38, lineHeight: 46, fontWeight: "800" }}>mac</Text>
          </Text>
          <Text className="mt-stack text-[17px] text-muted-foreground">Design your day. Build your future.</Text>
        </View>

        <View className="gap-item">
          {checkEmail ? (
            <Text className="text-[15px] text-foreground">
              Check your email and open the confirmation link, then sign in here.
            </Text>
          ) : null}
          <Input
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            accessibilityLabel="Email"
            keyboardType="email-address"
            textContentType="emailAddress"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Input
            value={password}
            onChangeText={setPassword}
            placeholder="Password"
            accessibilityLabel="Password"
            secureTextEntry
            textContentType={mode === "in" ? "password" : "newPassword"}
            autoComplete={mode === "in" ? "current-password" : "new-password"}
            onSubmitEditing={() => void submit()}
            returnKeyType="go"
          />
          {error ? <Text className="text-[15px] text-destructive">{error}</Text> : null}
          <Button className="min-h-[52px]" disabled={busy} onPress={() => void submit()}>
            {busy ? "One moment…" : mode === "in" ? "Sign in" : "Create account"}
          </Button>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setMode(mode === "in" ? "up" : "in");
              setError(null);
            }}
            className="min-h-[44px] items-center justify-center active:opacity-70"
          >
            <Text className="text-primary">{mode === "in" ? "New here? Create an account" : "Have an account? Sign in"}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
