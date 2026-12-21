import { randomUUID } from "expo-crypto";
import { Image } from "expo-image";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LoadFailed, RowsSkeleton } from "@/components/ScreenStates";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import {
  addWorkoutSet,
  deleteWorkout,
  deleteWorkoutSet,
  finishWorkout,
  getWorkout,
  listExercises,
  type GetWorkoutOutput,
  type ListExercisesOutput,
} from "@/lib/api.gen";
import { exerciseArt } from "@/lib/exercise-art";
import { success, tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { formatDay, formatKg, formatSet, parseAmount } from "@/lib/lifeos";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";
import { subscribeExercisePick } from "@/lib/workout-pick";
import { RetryableAdds } from "@/lib/retryable-add";

type Exercise = ListExercisesOutput["exercises"][number];
type LoggedSet = GetWorkoutOutput["sets"][number];
type Target = GetWorkoutOutput["plan"][number];
interface Block {
  exercise: Exercise;
  target: Target | null;
  sets: LoggedSet[];
}

export default function WorkoutScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const toast = useToast();
  const [workout, setWorkout] = useState<GetWorkoutOutput | null>(null);
  const [library, setLibrary] = useState<Exercise[]>([]);
  const [failed, setFailed] = useState(false);
  const [extras, setExtras] = useState<string[]>([]);
  const [drafts, setDrafts] = useState<Record<string, { reps: string; kg: string }>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const version = useRef(0);
  const writes = useRef(0);
  const setAttempts = useRef(new RetryableAdds<LoggedSet>());
  const [unsaved, setUnsaved] = useState<Record<string, boolean>>({});

  const load = useCallback(async () => {
    const v = ++version.current;
    try {
      const next = await getWorkout({ id });
      // An answer that started before a newer change would bring the older list back.
      if (v !== version.current || writes.current > 0) return;
      const pending = setAttempts.current.values();
      setWorkout({ ...next, sets: [...next.sets, ...pending.filter((s) => !next.sets.some((saved) => saved.id === s.id))] });
      setFailed(false);
    } catch {
      if (v === version.current) setFailed(true);
    }
  }, [id]);

  useEffect(() => {
    void load();
    listExercises()
      .then((r) => setLibrary(r.exercises))
      .catch(() => {});
  }, [load]);

  // The picker screen is on top when it reports a choice, so this listens for as long as the workout is open.
  useEffect(
    () =>
      subscribeExercisePick((exerciseId) => {
        setExtras((old) => (old.includes(exerciseId) ? old : [...old, exerciseId]));
      }),
    [],
  );

  const blocks = useMemo<Block[]>(() => {
    if (!workout) return [];
    const known = new Map<string, Exercise>();
    for (const e of library) known.set(e.id, e);
    for (const e of workout.exercises) known.set(e.id, e);
    const order = [...new Set([...workout.plan.map((p) => p.exerciseId), ...workout.sets.map((s) => s.exerciseId), ...extras])];
    return order.flatMap((exerciseId) => {
      const exercise = known.get(exerciseId);
      if (!exercise) return [];
      return [
        {
          exercise,
          target: workout.plan.find((p) => p.exerciseId === exerciseId) ?? null,
          sets: workout.sets.filter((s) => s.exerciseId === exerciseId),
        },
      ];
    });
  }, [workout, library, extras]);

  const draftOf = (block: Block) => {
    const typed = drafts[block.exercise.id];
    if (typed) return typed;
    const last = block.sets[block.sets.length - 1];
    if (last) return { reps: String(last.reps), kg: last.weightKg === null ? "" : String(last.weightKg) };
    return { reps: block.target && /^\d+$/.test(block.target.reps) ? block.target.reps : "", kg: "" };
  };

  const setDraft = (block: Block, change: Partial<{ reps: string; kg: string }>) => {
    setDrafts((old) => ({ ...old, [block.exercise.id]: { ...draftOf(block), ...change } }));
    setErrors((old) => ({ ...old, [block.exercise.id]: "" }));
  };

  const write = async (change: () => Promise<unknown>, failedMessage: string, undo: () => void) => {
    writes.current++;
    try {
      await change();
      return true;
    } catch {
      undo();
      toast.show({ message: failedMessage });
      return false;
    } finally {
      writes.current--;
      // The totals come from the saved sets, so they are read again after each change.
      if (writes.current === 0) void load();
    }
  };

  const saveSet = async (set: LoggedSet) => {
    const attempt = setAttempts.current.begin(set.id, () => set);
    if (!attempt) return;
    setUnsaved((old) => ({ ...old, [set.id]: true }));
    const saved = await write(
      () => addWorkoutSet({ id: attempt.id, workoutId: id, exerciseId: attempt.exerciseId, reps: attempt.reps, weightKg: attempt.weightKg }),
      "Set not confirmed. Check your connection and tap Retry set.",
      () => {},
    );
    setAttempts.current.complete(set.id, saved);
    setUnsaved((old) => ({ ...old, [set.id]: !saved }));
    if (writes.current === 0) void load();
  };

  const addSet = (block: Block) => {
    // The original Add button also retries an unconfirmed set instead of making another one.
    const pending = setAttempts.current.values().find((set) => set.exerciseId === block.exercise.id);
    if (pending) {
      void saveSet(pending);
      return;
    }
    const draft = draftOf(block);
    const reps = parseAmount(draft.reps);
    const kg = draft.kg.trim() === "" ? null : parseAmount(draft.kg);
    const fail = (message: string) => setErrors((old) => ({ ...old, [block.exercise.id]: message }));
    if (reps === null || !Number.isInteger(reps) || reps < 1 || reps > 1000) return fail("Enter the reps as a whole number, such as 10.");
    if (draft.kg.trim() !== "" && (kg === null || kg <= 0 || kg > 1000)) return fail("Enter the weight in kg, or leave it empty for bodyweight.");
    const set: LoggedSet = { id: randomUUID(), exerciseId: block.exercise.id, reps, weightKg: kg };
    tick();
    setWorkout((old) => (old ? { ...old, sets: [...old.sets, set] } : old));
    void saveSet(set);
  };

  const removeSet = (set: LoggedSet) => {
    setWorkout((old) => (old ? { ...old, sets: old.sets.filter((s) => s.id !== set.id) } : old));
    void write(
      () => deleteWorkoutSet({ id: set.id }),
      "Couldn't remove the set. Check your connection and try again.",
      () => setWorkout((old) => (old ? { ...old, sets: [...old.sets, set] } : old)),
    ).then((saved) => {
      if (!saved) return;
      toast.show({
        message: "Set removed",
        action: {
          label: "Undo",
          onPress: () => {
            const again: LoggedSet = { ...set, id: randomUUID() };
            setWorkout((old) => (old ? { ...old, sets: [...old.sets, again] } : old));
            void saveSet(again);
          },
        },
      });
    });
  };

  const finish = async (finished: boolean) => {
    if (busy) return;
    setBusy(true);
    try {
      await finishWorkout({ id, finished });
      if (finished) {
        success();
        toast.show({ message: "Workout finished" });
        router.back();
      } else {
        setWorkout((old) => (old ? { ...old, finished: false } : old));
      }
    } catch {
      toast.show({ message: "Couldn't save that. Check your connection and try again." });
    } finally {
      setBusy(false);
    }
  };

  const remove = () => {
    const run = async () => {
      try {
        await deleteWorkout({ id });
        toast.show({ message: "Workout deleted" });
        router.back();
      } catch {
        toast.show({ message: "Couldn't delete the workout. Check your connection and try again." });
      }
    };
    const question = "Delete this workout and all its sets? This can't be undone.";
    if (Platform.OS === "web") {
      // The browser's own question box; React Native's Alert does nothing on the web.
      if ((globalThis as { confirm?: (message: string) => boolean }).confirm?.(question)) void run();
      return;
    }
    Alert.alert("Delete workout", question, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => void run() },
    ]);
  };

  const header = workout ? (
    <View className="gap-stack pb-inset">
      <Text accessibilityRole="header" className="text-[28px] font-bold text-foreground">
        {workout.name}
      </Text>
      <Text className="text-[15px] text-muted-foreground">
        {`${formatDay(workout.date)} · ${workout.finished ? "Finished" : "In progress"}`}
      </Text>
      <View className="mt-stack flex-row">
        <Figure label="Sets" value={String(workout.setCount)} />
        <Figure label="Exercises" value={String(workout.exerciseCount)} />
        <Figure label="Kg moved" value={formatKg(workout.volumeKg)} />
      </View>
      {blocks.length === 0 ? (
        <Text className="mt-inset text-[17px] text-muted-foreground">Add your first exercise, then log each set as you do it.</Text>
      ) : null}
    </View>
  ) : (
    <View>{failed ? <LoadFailed what="this workout" onRetry={() => void load()} /> : <RowsSkeleton rows={6} />}</View>
  );

  const footer = workout ? (
    <View className="mt-inset gap-stack">
      <Button variant="tinted" className="min-h-[52px]" onPress={() => router.push("/workouts/pick")}>
        Add an exercise
      </Button>
      {workout.finished ? (
        <Button variant="tinted" className="min-h-[52px]" disabled={busy} onPress={() => void finish(false)}>
          Reopen workout
        </Button>
      ) : (
        <Button className="min-h-[52px]" disabled={busy} onPress={() => void finish(true)}>
          Finish workout
        </Button>
      )}
      <Pressable accessibilityRole="button" onPress={remove} className="mt-inset min-h-[44px] items-center justify-center active:opacity-70">
        <Text className="text-[17px] text-destructive">Delete workout</Text>
      </Pressable>
    </View>
  ) : undefined;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <Stack.Screen options={{ title: "Workout" }} />
      <FlatList
        data={blocks}
        keyExtractor={(b) => b.exercise.id}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: insets.bottom + space.group, gap: space.item }}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        renderItem={({ item }) => {
          const art = exerciseArt(item.exercise.slug);
          const draft = draftOf(item);
          const error = errors[item.exercise.id];
          return (
            <Card className="gap-item p-inset">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${item.exercise.name}. How to do it`}
                onPress={() => router.push({ pathname: "/exercises/[id]", params: { id: item.exercise.id } })}
                className="min-h-[56px] flex-row items-center gap-item active:opacity-70"
              >
                {art ? (
                  <Image source={art} style={{ width: 56, height: 56, borderRadius: 14 }} contentFit="cover" />
                ) : (
                  <View className="h-[56px] w-[56px] rounded-[14px] bg-muted" />
                )}
                <View className="flex-1">
                  <Text className="text-[17px] font-semibold text-foreground">{item.exercise.name}</Text>
                  <Text className="text-[13px] text-muted-foreground">
                    {item.target
                      ? `Plan: ${item.target.sets} × ${item.target.reps} · rest ${item.target.restSeconds} sec`
                      : item.exercise.primaryMuscles.join(", ")}
                  </Text>
                </View>
                {item.target ? (
                  <Text className="text-[15px] font-semibold text-primary" style={{ fontVariant: ["tabular-nums"] }}>
                    {`${Math.min(item.sets.length, item.target.sets)}/${item.target.sets}`}
                  </Text>
                ) : null}
              </Pressable>

              {item.sets.map((set, i) => (
                <View key={set.id} className="min-h-[44px] flex-row items-center gap-item">
                  <View className="h-[28px] w-[28px] items-center justify-center rounded-full bg-primary/15">
                    <Text className="text-[13px] font-bold text-primary" style={{ fontVariant: ["tabular-nums"] }}>
                      {String(i + 1)}
                    </Text>
                  </View>
                  <Text className="flex-1 text-[17px] text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                    {formatSet(set)}
                  </Text>
                  {unsaved[set.id] ? (
                    <Button variant="tinted" accessibilityLabel={`Retry set ${i + 1} of ${item.exercise.name}`} onPress={() => void saveSet(set)}>
                      Retry set
                    </Button>
                  ) : <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove set ${i + 1} of ${item.exercise.name}`}
                    onPress={() => removeSet(set)}
                    className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-60"
                  >
                    <SymbolView {...symbolProps("xmark.circle.fill")} size={22} tintColor={colors.mutedForeground} />
                  </Pressable>}
                </View>
              ))}

              <View className="flex-row items-center gap-stack">
                <Input
                  value={draft.reps}
                  onChangeText={(reps) => setDraft(item, { reps })}
                  placeholder="Reps"
                  accessibilityLabel={`Reps for ${item.exercise.name}`}
                  keyboardType="number-pad"
                  maxLength={4}
                  className="min-w-0 flex-1 text-center"
                />
                <Input
                  value={draft.kg}
                  onChangeText={(kg) => setDraft(item, { kg })}
                  placeholder="kg"
                  accessibilityLabel={`Weight in kilograms for ${item.exercise.name}`}
                  keyboardType="decimal-pad"
                  maxLength={6}
                  className="min-w-0 flex-1 text-center"
                />
                <Button className="px-[18px]" accessibilityLabel={`Add set of ${item.exercise.name}`} onPress={() => addSet(item)}>
                  Add set
                </Button>
              </View>
              {error ? <Text className="text-[15px] text-destructive">{error}</Text> : null}
            </Card>
          );
        }}
      />
    </KeyboardAvoidingView>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1" accessible accessibilityLabel={`${label}: ${value}`}>
      <Text className="text-[22px] font-bold text-foreground" style={{ fontVariant: ["tabular-nums"], lineHeight: 28 }}>
        {value}
      </Text>
      <Text className="text-[13px] text-muted-foreground">{label}</Text>
    </View>
  );
}
