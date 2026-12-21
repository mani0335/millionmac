import { randomUUID } from "expo-crypto";
import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChoiceChip } from "@/components/ChoiceChip";
import { useTabBarClearance } from "@/components/floating-tab-bar";
import { LoadFailed } from "@/components/ScreenStates";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import {
  createWorkout,
  listExercises,
  listWorkoutPlans,
  listWorkouts,
  type ListExercisesOutput,
  type ListWorkoutPlansOutput,
  type ListWorkoutsOutput,
} from "@/lib/api.gen";
import { exerciseArt } from "@/lib/exercise-art";
import { readable, READABLE_WIDTH } from "@/lib/layout";
import { DAY_LETTERS, difficultyLabel, EXERCISE_CATEGORIES, countOf, formatDay, formatKg, localDate, useLifeColors } from "@/lib/lifeos";
import { symbolProps } from "@/lib/symbols";
import { hairline, space, useAppColorScheme, useThemeColors } from "@/lib/theme";

type Exercise = ListExercisesOutput["exercises"][number];
type Plan = ListWorkoutPlansOutput["plans"][number];

export default function GymScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const life = useLifeColors();
  const colors = useThemeColors();
  const toast = useToast();
  const dark = useAppColorScheme() === "dark";
  const { width: windowWidth } = useWindowDimensions();
  const [exercises, setExercises] = useState<Exercise[] | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [log, setLog] = useState<ListWorkoutsOutput | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [muscle, setMuscle] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  // One id per attempt to start a free workout, so a retry after a lost answer creates nothing twice.
  const pendingId = useRef<string | null>(null);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const [list, routines] = await Promise.all([listExercises(), listWorkoutPlans()]);
      setExercises(list.exercises);
      setPlans(routines.plans);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Workouts change on other screens, so they are read again each time this tab comes back.
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      listWorkouts({ date: localDate() })
        .then((next) => {
          if (alive) setLog(next);
        })
        .catch(() => {});
      return () => {
        alive = false;
      };
    }, []),
  );

  const muscles = useMemo(() => {
    const count = new Map<string, number>();
    for (const e of exercises ?? []) for (const m of e.primaryMuscles) count.set(m, (count.get(m) ?? 0) + 1);
    return [...count.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([m]) => m);
  }, [exercises]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (exercises ?? []).filter(
      (e) =>
        (!category || e.category === category) &&
        (!muscle || e.primaryMuscles.includes(muscle)) &&
        (!q || e.name.toLowerCase().includes(q) || e.equipment.toLowerCase().includes(q) || e.primaryMuscles.some((m) => m.toLowerCase().includes(q))),
    );
  }, [exercises, category, muscle, query]);

  const startFree = async () => {
    if (starting) return;
    setStarting(true);
    const id = (pendingId.current ??= randomUUID());
    try {
      await createWorkout({ id, date: localDate(), name: "Workout" });
      pendingId.current = null;
      router.push({ pathname: "/workouts/[id]", params: { id } });
    } catch {
      toast.show({ message: "Couldn't start the workout. Check your connection and try again." });
    } finally {
      setStarting(false);
    }
  };

  // Two columns on a phone, more on a wide screen, inside the readable column.
  const inner = Math.min(windowWidth, READABLE_WIDTH) - space.margin * 2;
  const columns = Math.max(2, Math.floor((inner + space.item) / (170 + space.item)));
  const cardWidth = (inner - space.item * (columns - 1)) / columns;
  const edge = dark ? "rgba(255,255,255,0.10)" : "rgba(10,20,40,0.10)";
  const today = localDate();
  const open = log?.workouts.find((w) => !w.finished) ?? null;
  const recent = log?.workouts.slice(0, 3) ?? [];

  const header = (
    <View className="pb-inset">
      <Text accessibilityRole="header" className="text-[28px] font-bold text-foreground">
        Gym
      </Text>

      {log ? (
        <Card className="mt-inset gap-inset p-inset">
          <View className="flex-row">
            <Stat label="Workouts" value={String(log.week.workouts)} />
            <Stat label="Sets" value={String(log.week.sets)} />
            <Stat label="Kg moved" value={formatKg(log.week.volumeKg)} />
          </View>
          <View className="flex-row justify-between" accessible accessibilityLabel={`This week: workouts on ${log.week.days.filter((d) => d.workouts > 0).length} of 7 days`}>
            {log.week.days.map((d, i) => {
              const done = d.workouts > 0;
              return (
                <View key={d.date} className="items-center gap-inline">
                  <View
                    className="h-[30px] w-[30px] items-center justify-center rounded-full"
                    style={{
                      backgroundColor: done ? colors.primary : colors.muted,
                      borderWidth: d.date === today ? 2 : 0,
                      borderColor: done ? colors.foreground : colors.primary,
                    }}
                  >
                    {done ? <SymbolView {...symbolProps("checkmark")} size={15} tintColor={colors.primaryForeground} /> : null}
                  </View>
                  <Text className="text-[13px] text-muted-foreground">{DAY_LETTERS[(i + 1) % 7]}</Text>
                </View>
              );
            })}
          </View>
          <Text className="text-[13px] text-muted-foreground">This week, Monday to Sunday, from the workouts you logged.</Text>
        </Card>
      ) : (
        <View className="mt-inset h-[150px] rounded-card bg-muted" accessibilityLabel="Loading" />
      )}

      <View className="mt-inset gap-stack">
        {open ? (
          <Button className="min-h-[52px]" onPress={() => router.push({ pathname: "/workouts/[id]", params: { id: open.id } })}>
            {`Continue ${open.name}`}
          </Button>
        ) : null}
        <Button variant={open ? "tinted" : "default"} className="min-h-[52px]" disabled={starting} onPress={() => void startFree()}>
          {starting ? "Starting…" : "Start an empty workout"}
        </Button>
      </View>

      {plans.length > 0 ? (
        <>
          <Heading>Ready-made workouts</Heading>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            style={{ marginHorizontal: -space.margin }}
            contentContainerStyle={{ gap: space.item, paddingHorizontal: space.margin }}
          >
            {plans.map((p) => {
              const art = p.coverSlug ? exerciseArt(p.coverSlug) : undefined;
              return (
                <Pressable
                  key={p.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${p.name}. ${difficultyLabel(p.level)}, about ${p.minutes} minutes, ${p.exerciseCount} exercises`}
                  onPress={() => router.push({ pathname: "/routines/[id]", params: { id: p.id } })}
                  className="w-[210px] overflow-hidden rounded-card bg-card active:opacity-80"
                  style={{ borderWidth: hairline, borderColor: edge }}
                >
                  <View className="h-[150px] bg-muted">
                    {art ? <Image source={art} style={{ width: "100%", height: "100%" }} contentFit="cover" /> : null}
                  </View>
                  <View className="gap-inline p-item">
                    <Text className="text-[17px] font-semibold text-foreground" numberOfLines={1}>
                      {p.name}
                    </Text>
                    <Text className="text-[13px] font-semibold" style={{ color: life.hue("cyan") }} numberOfLines={1}>
                      {p.focus}
                    </Text>
                    <Text className="text-[13px] text-muted-foreground" numberOfLines={1}>
                      {`${difficultyLabel(p.level)} · ${p.minutes} min · ${p.exerciseCount} exercises`}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        </>
      ) : null}

      {recent.length > 0 ? (
        <>
          <Heading>Your latest workouts</Heading>
          <Card className="px-inset">
            {recent.map((w, i) => (
              <View key={w.id}>
                {i > 0 ? <View className="h-hairline bg-border" /> : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${w.name}, ${formatDay(w.date)}, ${countOf(w.setCount, "set")}. Open`}
                  onPress={() => router.push({ pathname: "/workouts/[id]", params: { id: w.id } })}
                  className="min-h-[60px] flex-row items-center gap-item active:opacity-70"
                >
                  <View className="flex-1">
                    <Text className="text-[17px] text-foreground" numberOfLines={1}>
                      {w.name}
                    </Text>
                    <Text className="text-[13px] text-muted-foreground">
                      {`${formatDay(w.date)} · ${w.finished ? "Finished" : "In progress"}`}
                    </Text>
                  </View>
                  <Text className="text-[15px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                    {w.volumeKg > 0 ? `${countOf(w.setCount, "set")} · ${formatKg(w.volumeKg)} kg` : countOf(w.setCount, "set")}
                  </Text>
                </Pressable>
              </View>
            ))}
          </Card>
          <Button variant="ghost" className="self-start" onPress={() => router.push("/workouts")}>
            See all workouts
          </Button>
        </>
      ) : null}

      <Heading>{exercises ? `Exercise library · ${exercises.length}` : "Exercise library"}</Heading>
      <Input
        value={query}
        onChangeText={setQuery}
        placeholder="Search exercises, muscles or equipment"
        accessibilityLabel="Search exercises"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        clearButtonMode="while-editing"
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        className="mt-item"
        style={{ marginHorizontal: -space.margin }}
        contentContainerStyle={{ gap: space.stack, paddingHorizontal: space.margin }}
      >
        <ChoiceChip label="All" selected={category === null} onPress={() => setCategory(null)} />
        {EXERCISE_CATEGORIES.map((c) => (
          <ChoiceChip key={c.value} label={c.label} selected={category === c.value} onPress={() => setCategory(c.value)} />
        ))}
      </ScrollView>
      {muscles.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          className="mt-stack"
          style={{ marginHorizontal: -space.margin }}
          contentContainerStyle={{ gap: space.stack, paddingHorizontal: space.margin }}
        >
          <ChoiceChip label="Any muscle" selected={muscle === null} onPress={() => setMuscle(null)} />
          {muscles.map((m) => (
            <ChoiceChip key={m} label={m} selected={muscle === m} onPress={() => setMuscle(m)} />
          ))}
        </ScrollView>
      ) : null}
      {exercises === null ? (
        failed ? (
          <LoadFailed what="the exercises" onRetry={() => void load()} />
        ) : (
          <View className="mt-inset flex-row flex-wrap" style={{ gap: space.item }} accessibilityLabel="Loading">
            {Array.from({ length: 4 }, (_, i) => (
              <View key={i} className="rounded-[18px] bg-muted" style={{ width: cardWidth, height: cardWidth }} />
            ))}
          </View>
        )
      ) : null}
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <FlatList
        key={columns}
        data={shown}
        numColumns={columns}
        keyExtractor={(e) => e.id}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        columnWrapperStyle={{ gap: space.item }}
        contentContainerStyle={{
          ...readable,
          paddingHorizontal: space.margin,
          paddingTop: (Platform.OS === "ios" ? 0 : insets.top) + space.inset,
          paddingBottom: clearance + space.group,
          gap: space.margin,
        }}
        ListHeaderComponent={header}
        ListEmptyComponent={
          exercises !== null ? (
            <Text className="text-[17px] text-muted-foreground">No exercises match. Try another word, area or muscle.</Text>
          ) : undefined
        }
        renderItem={({ item }) => {
          const art = exerciseArt(item.slug);
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${item.name}. ${item.primaryMuscles.join(", ")}. ${difficultyLabel(item.difficulty)}`}
              onPress={() => router.push({ pathname: "/exercises/[id]", params: { id: item.id } })}
              style={{ width: cardWidth }}
              className="active:opacity-80"
            >
              <View
                className="overflow-hidden rounded-[18px] bg-muted"
                style={{ width: cardWidth, height: cardWidth, borderWidth: hairline, borderColor: edge }}
              >
                {art ? <Image source={art} style={{ width: "100%", height: "100%" }} contentFit="cover" /> : null}
                <View className="absolute bottom-[8px] left-[8px] rounded-full px-[10px] py-[4px]" style={{ backgroundColor: "rgba(8,12,22,0.72)" }}>
                  <Text className="text-[13px] font-semibold" style={{ color: "#ffffff" }}>
                    {difficultyLabel(item.difficulty)}
                  </Text>
                </View>
              </View>
              <Text className="mt-stack text-[17px] font-semibold text-foreground" numberOfLines={2}>
                {item.name}
              </Text>
              <Text className="text-[13px] font-semibold" style={{ color: life.hue("violet") }} numberOfLines={1}>
                {item.primaryMuscles.join(", ")}
              </Text>
              <Text className="text-[13px] text-muted-foreground" numberOfLines={1}>
                {item.equipment}
              </Text>
            </Pressable>
          );
        }}
      />
    </KeyboardAvoidingView>
  );
}

function Heading({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" className="mb-item mt-group text-[15px] font-semibold text-muted-foreground">
      {children}
    </Text>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1" accessible accessibilityLabel={`${label} this week: ${value}`}>
      <Text className="text-[28px] font-bold text-foreground" style={{ fontVariant: ["tabular-nums"], lineHeight: 34 }}>
        {value}
      </Text>
      <Text className="text-[13px] text-muted-foreground">{label}</Text>
    </View>
  );
}
