import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { LoadFailed, RowsSkeleton } from "@/components/ScreenStates";
import { TabActionFab } from "@/components/tab-action";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { listHabits } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { scheduleLabel, targetLabel, type Habit, useLifeColors } from "@/lib/lifeos";
import { tabAction } from "@/lib/tabs";
import { space } from "@/lib/theme";

const ORDER = { active: 0, paused: 1, archived: 2 } as Record<string, number>;

export default function HabitsScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const life = useLifeColors();
  const [habits, setHabits] = useState<Habit[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      const { habits: next } = await listHabits();
      setHabits([...next].sort((a, b) => (ORDER[a.status] ?? 3) - (ORDER[b.status] ?? 3)));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const header = (
    <View className="mb-margin">
      <Text accessibilityRole="header" className="text-[28px] font-bold text-foreground">
        Habits
      </Text>
      {habits === null && !failed ? (
        <View className="mt-group">
          <RowsSkeleton />
        </View>
      ) : null}
      {failed && habits === null ? <LoadFailed what="your habits" onRetry={() => void load()} /> : null}
    </View>
  );

  return (
    <View className="flex-1 bg-background">
      <FlatList
        data={habits ?? []}
        keyExtractor={(h) => h.id}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          ...readable,
          paddingHorizontal: space.margin,
          paddingTop: (Platform.OS === "ios" ? 0 : insets.top) + space.inset,
          paddingBottom: clearance + space.group,
        }}
        ListHeaderComponent={header}
        ListEmptyComponent={
          habits !== null ? (
            <View className="items-start gap-item">
              <Text className="text-[17px] text-foreground">The habits you create will be listed here.</Text>
              <Button onPress={() => router.push("/habit")}>Add your first habit</Button>
            </View>
          ) : undefined
        }
        ItemSeparatorComponent={() => <View className="ml-[28px] h-hairline bg-border" />}
        renderItem={({ item }) => {
          const target = targetLabel(item);
          const state = item.status === "paused" ? "Paused" : item.status === "archived" ? "Archived" : null;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Edit ${item.name}`}
              onPress={() => router.push({ pathname: "/habit", params: { id: item.id } })}
              className="min-h-[64px] flex-row items-center gap-item py-stack active:opacity-70"
            >
              <View
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: 8,
                  backgroundColor: life.hue(item.color),
                  opacity: item.status === "active" ? 1 : 0.35,
                }}
              />
              <View className="flex-1">
                <Text className={item.status === "active" ? "text-[17px] text-foreground" : "text-[17px] text-muted-foreground"}>
                  {item.name}
                </Text>
                <Text className="text-[13px] text-muted-foreground">
                  {[state, scheduleLabel(item), target].filter(Boolean).join(", ")}
                </Text>
              </View>
              <Text className="text-[13px] text-muted-foreground">{item.category}</Text>
            </Pressable>
          );
        }}
      />
      <TabActionFab action={tabAction} />
    </View>
  );
}
