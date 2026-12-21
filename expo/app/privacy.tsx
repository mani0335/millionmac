import { ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { space } from "@/lib/theme";

const PARAGRAPHS = [
  "MILLIONmac stores the email address you sign in with, your name, your wake-up time, bedtime and timezone, the body and lifestyle details you add, and the habits, food, water and workouts you record.",
  "This information is used only to show you your own day and progress. Only you can read or change it.",
  "You can delete your account and everything you recorded at any time from the You tab. Deleting is permanent.",
];

export default function PrivacyScreen() {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: insets.bottom + space.group, gap: space.inset }}
    >
      {PARAGRAPHS.map((p) => (
        <Text key={p} className="text-[17px] leading-[24px] text-foreground">
          {p}
        </Text>
      ))}
    </ScrollView>
  );
}
