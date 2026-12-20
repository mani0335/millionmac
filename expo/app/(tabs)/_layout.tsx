import { Redirect } from "expo-router";
import { NativeTabs } from "expo-router/native-tabs";
import { View } from "react-native";

import { usePlatformTabsOptions } from "@/components/native";
import { tabActionTrigger } from "@/components/tab-action-trigger";
import { useOnboarding } from "@/lib/onboarding";
import { useSession } from "@/lib/supabase-auth";
import { tabAction, tabs } from "@/lib/tabs";
import { useThemeColors } from "@/lib/theme";

export default function TabsLayout() {
  const options = usePlatformTabsOptions();
  const colors = useThemeColors();
  const { session, loading } = useSession();
  const onboarding = useOnboarding(session?.user.id);
  if (loading) return <View className="flex-1 bg-background" />;
  if (!session) return <Redirect href="/sign-in" />;
  if (onboarding === "loading") return <View className="flex-1 bg-background" />;
  if (onboarding === "needed") return <Redirect href="/onboarding" />;
  return (
    <NativeTabs {...options} tintColor={colors.primary} labelVisibilityMode="labeled">
      {tabs.map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name}>
          <NativeTabs.Trigger.Icon sf={tab.sf} md={tab.md} />
          <NativeTabs.Trigger.Label>{tab.title}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
      {tabActionTrigger(tabAction)}
    </NativeTabs>
  );
}
