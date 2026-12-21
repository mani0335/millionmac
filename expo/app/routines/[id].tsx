import { randomUUID } from "expo-crypto";
import { Image } from "expo-image";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LoadFailed, RowsSkeleton } from "@/components/ScreenStates";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { createWorkout, getWorkoutPlan, type GetWorkoutPlanOutput } from "@/lib/api.gen";
import { exerciseArt } from "@/lib/exercise-art";
import { readable } from "@/lib/layout";
import { difficultyLabel, localDate } from "@/lib/lifeos";
import { space } from "@/lib/theme";

type Item = GetWorkoutPlanOutput["items"][number];

export default function RoutineScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [plan, setPlan] = useState<GetWorkoutPlanOutput | null>(null);
  const [failed, setFailed] = useState(false);
  const [starting, setStarting] = useState(false);
  // One id per attempt, so a retry after a lost answer starts nothing twice.
  const pendingId = useRef<string | null>(null);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setPlan(await getWorkoutPlan({ id }));
    } catch {
      setFailed(true);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const start = async () => {
    if (!plan || starting) return;
    setStarting(true);
    const workoutId = (pendingId.current ??= randomUUID());
    try {
      await createWorkout({ id: workoutId, date: localDate(), name: plan.name, planId: plan.id });
      pendingId.current = null;
      router.replace({ pathname: "/workouts/[id]", params: { id: workoutId } });
    } catch {
      toast.show({ message: "Couldn't start the workout. Check your connection and try again." });
    } finally {
      setStarting(false);
    }
  };

  const header = plan ? (
    <View className="gap-stack pb-inset">
      <Text accessibilityRole="header" className="text-[28px] font-bold text-foreground">
        {plan.name}
      </Text>
      <Text className="text-[15px] font-semibold text-primary">
        {`${difficultyLabel(plan.level)} · about ${plan.minutes} min · ${plan.focus}`}
      </Text>
      <Text className="text-[17px] text-muted-foreground">{plan.summary}</Text>
    </View>
  ) : (
    <View>{failed ? <LoadFailed what="this workout" onRetry={() => void load()} /> : <RowsSkeleton rows={6} />}</View>
  );

  return (
    <View className="flex-1 bg-background">
      <Stack.Screen options={{ title: "" }} />
      <FlatList
        data={plan?.items ?? []}
        keyExtractor={(item: Item) => item.exercise.id}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: space.group }}
        ListHeaderComponent={header}
        ItemSeparatorComponent={() => <View className="ml-[76px] h-hairline bg-border" />}
        ListFooterComponent={
          plan ? (
            <Text className="mt-inset text-[13px] text-muted-foreground">
              Sets, reps and rests are a starting point. Pick a weight that leaves two reps in hand, and stop if you feel pain.
            </Text>
          ) : undefined
        }
        renderItem={({ item, index }) => {
          const art = exerciseArt(item.exercise.slug);
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${index + 1}. ${item.exercise.name}, ${item.sets} sets of ${item.reps}, rest ${item.restSeconds} seconds. How to do it`}
              onPress={() => router.push({ pathname: "/exercises/[id]", params: { id: item.exercise.id } })}
              className="min-h-[80px] flex-row items-center gap-item active:opacity-70"
            >
              {art ? (
                <Image source={art} style={{ width: 64, height: 64, borderRadius: 14 }} contentFit="cover" />
              ) : (
                <View className="h-[64px] w-[64px] rounded-[14px] bg-muted" />
              )}
              <View className="flex-1">
                <Text className="text-[17px] text-foreground">{item.exercise.name}</Text>
                <Text className="text-[13px] text-muted-foreground">{item.exercise.primaryMuscles.join(", ")}</Text>
              </View>
              <View className="items-end">
                <Text className="text-[17px] font-semibold text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                  {`${item.sets} × ${item.reps}`}
                </Text>
                <Text className="text-[13px] text-muted-foreground">{`rest ${item.restSeconds} sec`}</Text>
              </View>
            </Pressable>
          );
        }}
      />
      {plan ? (
        <View className="bg-background" style={{ ...readable, paddingHorizontal: space.margin, paddingTop: space.stack, paddingBottom: insets.bottom + space.item }}>
          <Button className="min-h-[52px]" disabled={starting} onPress={() => void start()}>
            {starting ? "Starting…" : "Start this workout"}
          </Button>
        </View>
      ) : null}
    </View>
  );
}
