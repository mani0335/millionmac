import { Redirect } from "expo-router";
import { Tabs } from "expo-router/js-tabs";
import { SymbolView } from "expo-symbols";
import { View } from "react-native";

import { FloatingTabBar } from "@/components/floating-tab-bar";
import { useOnboarding } from "@/lib/onboarding";
import { useSession } from "@/lib/supabase-auth";
import { tabAction, tabs } from "@/lib/tabs";
import { useThemeColors } from "@/lib/theme";

export default function TabsLayout() {
  const colors = useThemeColors();
  const { session, loading } = useSession();
  const onboarding = useOnboarding(session?.user.id);
  if (loading) return <View className="flex-1 bg-background" />;
  if (!session) return <Redirect href="/sign-in" />;
  if (onboarding === "loading") return <View className="flex-1 bg-background" />;
  if (onboarding === "needed") return <Redirect href="/onboarding" />;
  return (
    <Tabs
      screenOptions={{ headerShown: false, tabBarActiveTintColor: colors.primary }}
      tabBar={(props) => <FloatingTabBar {...props} action={tabAction} />}
    >
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ color, size }) => <SymbolView name={{ web: tab.web }} tintColor={color} size={size} />,
          }}
        />
      ))}
      <Tabs.Screen name="action" options={{ href: null }} />
    </Tabs>
  );
}
