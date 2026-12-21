import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LoadFailed, RowsSkeleton } from "@/components/ScreenStates";
import { Text } from "@/components/ui/Text";
import { listWorkouts, type ListWorkoutsOutput } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { countOf, formatDay, formatKg, localDate } from "@/lib/lifeos";
import { space } from "@/lib/theme";

type Workout = ListWorkoutsOutput["workouts"][number];

export default function WorkoutHistoryScreen() {
  const insets = useSafeAreaInsets();
  const [workouts, setWorkouts] = useState<Workout[] | null>(null);
  const [next, setNext] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const [more, setMore] = useState(false);
  const version = useRef(0);

  const first = useCallback(async () => {
    const v = ++version.current;
    setFailed(false);
    try {
      const page = await listWorkouts({ date: localDate() });
      if (v !== version.current) return;
      setWorkouts(page.workouts);
      setNext(page.nextOffset);
    } catch {
      if (v === version.current) setFailed(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void first();
    }, [first]),
  );

  const loadMore = async () => {
    if (next === null || more) return;
    const v = version.current;
    setMore(true);
    try {
      const page = await listWorkouts({ date: localDate(), offset: next });
      if (v !== version.current) return;
      setWorkouts((old) => {
        const seen = new Set((old ?? []).map((w) => w.id));
        return [...(old ?? []), ...page.workouts.filter((w) => !seen.has(w.id))];
      });
      setNext(page.nextOffset);
    } catch {
      // The next scroll to the end tries again.
    } finally {
      setMore(false);
    }
  };

  return (
    <View className="flex-1 bg-background">
      <FlatList
        data={workouts ?? []}
        keyExtractor={(w) => w.id}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: insets.bottom + space.group }}
        onEndReached={() => void loadMore()}
        onEndReachedThreshold={0.4}
        ListHeaderComponent={
          workouts === null ? (
            failed ? <LoadFailed what="your workouts" onRetry={() => void first()} /> : <RowsSkeleton rows={6} />
          ) : undefined
        }
        ListEmptyComponent={
          workouts !== null ? (
            <Text className="text-[17px] text-muted-foreground">Workouts you log will be listed here, newest first.</Text>
          ) : undefined
        }
        ListFooterComponent={more ? <ActivityIndicator style={{ marginTop: space.inset }} /> : undefined}
        ItemSeparatorComponent={() => <View className="h-hairline bg-border" />}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${item.name}, ${formatDay(item.date)}, ${countOf(item.setCount, "set")}. Open`}
            onPress={() => router.push({ pathname: "/workouts/[id]", params: { id: item.id } })}
            className="min-h-[64px] flex-row items-center gap-item active:opacity-70"
          >
            <View className="flex-1">
              <Text className="text-[17px] text-foreground" numberOfLines={1}>
                {item.name}
              </Text>
              <Text className="text-[13px] text-muted-foreground">
                {`${formatDay(item.date)} · ${item.finished ? "Finished" : "In progress"} · ${countOf(item.exerciseCount, "exercise")}`}
              </Text>
            </View>
            <Text className="text-[15px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>
              {item.volumeKg > 0 ? `${countOf(item.setCount, "set")} · ${formatKg(item.volumeKg)} kg` : countOf(item.setCount, "set")}
            </Text>
          </Pressable>
        )}
      />
    </View>
  );
}
